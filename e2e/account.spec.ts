import { expect, test } from "@playwright/test";
import { IMAGE, message, OWNER } from "./helpers";

test.describe.configure({ mode: "serial" });

test("settings reach the public pages, and typing isn't undone", async ({ browser, page }) => {
  await page.goto("/auth");
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill(OWNER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Agency name").fill("Northlight Studio");
  await page.getByRole("link", { name: "Branding" }).click();
  // Saves the logo right away, which refreshes the settings behind the form.
  await page.getByLabel("Choose a logo").setInputFiles(IMAGE);
  await message(page, "Logo saved");
  await page.getByRole("button", { name: "Emerald" }).click();
  await page.getByRole("link", { name: "Public pages" }).click();
  await page.getByLabel("Split").check();
  await page.getByRole("button", { name: "Save changes" }).click();
  await message(page, "Settings saved");

  const guest = await (await browser.newContext()).newPage();
  await guest.goto("/contact");
  await expect(guest).toHaveTitle("Contact · Northlight Studio");
  await expect(guest.getByRole("complementary")).toContainText("Northlight Studio");
  await expect(guest.getByRole("complementary")).toHaveCSS("background-color", "rgb(4, 120, 87)");
});

test("nobody can create an account or get in uninvited", async ({ page }) => {
  await page.goto("/clients");
  await expect(page).toHaveURL(/\/auth/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create owner account" })).toHaveCount(0);
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await message(page, "That email and password don't match.");
  await expect(page).toHaveURL(/\/auth/);
});

test("a forgotten password can be replaced", async ({ page, request }) => {
  const { mailUrl } = test.info().config.metadata as { mailUrl: string };
  await request.delete(`${mailUrl}/api/v1/messages`);
  await page.goto("/auth");
  await page.getByRole("button", { name: "Forgot your password?" }).click();
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByRole("button", { name: "Send reset link" }).click();

  let link = "";
  await expect(async () => {
    const response = await request.get(`${mailUrl}/api/v1/message/latest`);
    const { Text } = (await response.json()) as { Text: string };
    link = /http\S+verify\S+/.exec(Text)![0].replace(/\)$/, "");
  }).toPass();

  await page.goto(link);
  await page.getByLabel("New password").fill("another-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill("another-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
