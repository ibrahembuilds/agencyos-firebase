import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { act, addProject, choose, message, unique, visitor } from "./helpers";

const PASSWORD = "a-teammates-password";

/** Invites someone on the team page and returns their link. */
async function invite(page: Page, email: string) {
  await page.goto("/team");
  await page.getByRole("button", { name: "Invite" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByRole("button", { name: "Create invitation link" }).click();
  const link = await page.getByLabel("Invitation link").inputValue();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listitem").filter({ hasText: email })).toContainText("7 days");
  return link;
}

test("a teammate joins, works along, and loses access when removed", async ({ page, browser }) => {
  test.slow();
  const name = unique("Maya");
  const link = await invite(page, `${name.replace(" ", ".").toLowerCase()}@example.com`);

  const teammate = await visitor(browser);
  await teammate.goto(link);
  await teammate.getByLabel("Your name").fill(name);
  await teammate.getByLabel("Password").fill(PASSWORD);
  await teammate.getByRole("button", { name: "Join" }).click();
  await expect(teammate.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // What only admins may see isn't offered, nor shown to who knows the address.
  const menu = teammate.getByRole("navigation", { name: "Main" });
  await expect(menu.getByRole("link", { name: "Clients" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Invoices" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await teammate.goto("/invoices");
  await expect(teammate.getByText("This page is for admins")).toBeVisible();

  // The person who invited them gives them a task, and they hear about it at once.
  const project = unique("Online shop");
  const task = unique("Write the texts");
  await addProject(page, project);
  await page.getByRole("button", { name: "Add task" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Task").fill(task);
  await choose(form, "Assigned to", name);
  await form.getByRole("button", { name: "Add task" }).click();

  // Other tests cause notifications too, such as for new leads.
  await teammate.getByRole("button", { name: /^Notifications, \d+ unread/ }).click();
  await teammate.getByRole("button", { name: task }).click();
  const theirs = teammate.getByRole("dialog");
  await expect(theirs.getByLabel("Task")).toHaveValue(task);
  await theirs.getByLabel("Add a comment").fill("How long may they be?");
  await theirs.getByRole("button", { name: "Comment" }).click();
  await expect(theirs.getByText("How long may they be?")).toBeVisible();

  // Nobody reloads anything: the comment shows up by itself.
  const row = page.getByRole("listitem").filter({ hasText: task });
  await expect(row).toContainText("1 comment");
  await page.getByRole("button", { name: task, exact: true }).click();
  await expect(form.getByText("How long may they be?")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/team");
  await act(page, name, "Remove from team");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await message(page, `${name} was removed`);
  await expect(teammate.getByText("You're not on this team")).toBeVisible();
  await teammate.goto("/clients");
  await expect(teammate.getByText("You're not on this team")).toBeVisible();
});

test("an invitation is for one person, once, and an old account can return", async ({
  page,
  browser,
}) => {
  test.slow();
  const name = unique("Noor");
  const email = `${name.replace(" ", ".").toLowerCase()}@example.com`;
  const first = await invite(page, email);

  await page.goto(first);
  await expect(page.getByText(`This invitation is for ${email}`)).toBeVisible();

  const teammate = await visitor(browser);
  await teammate.goto(first);
  await teammate.getByLabel("Your name").fill(name);
  await teammate.getByLabel("Password").fill(PASSWORD);
  await teammate.getByRole("button", { name: "Join" }).click();
  await expect(teammate.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const stranger = await visitor(browser);
  await stranger.goto(first);
  await expect(stranger.getByText("This invitation doesn't work")).toBeVisible();

  await page.goto("/team");
  await act(page, name, "Remove from team");
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await message(page, `${name} was removed`);

  // A new browser, in which they fill in the form as if they were new.
  const returning = await visitor(browser);
  await returning.goto(await invite(page, email));
  await returning.getByLabel("Your name").fill(name);
  await returning.getByLabel("Password").fill("something-else");
  await returning.getByRole("button", { name: "Join" }).click();
  await message(returning, "You already have an account.");
  await returning.getByLabel("Password").fill(PASSWORD);
  await returning.getByRole("button", { name: "Join" }).click();
  await expect(returning.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("strangers can't listen in on the team", async () => {
  const { supabaseUrl, supabaseKey } = test.info().config.metadata as Record<string, string>;
  const stranger = createClient(supabaseUrl, supabaseKey);
  const joined = await new Promise((resolve) =>
    stranger.channel("team", { config: { private: true } }).subscribe(resolve),
  );
  await stranger.removeAllChannels();
  expect(joined).toBe("CHANNEL_ERROR");
});

test("someone who has to confirm their email first is told so", async ({ page, browser }) => {
  const link = await invite(page, `${unique("riley").replace(" ", ".")}@example.com`);
  const teammate = await visitor(browser);
  // Hosted Supabase asks for this by default, and then doesn't sign them in yet.
  await teammate.route("**/auth/v1/signup*", async (route) => {
    const response = await route.fetch();
    const { user } = (await response.json()) as { user: object };
    await route.fulfill({ response, json: user });
  });
  await teammate.goto(link);
  await teammate.getByLabel("Your name").fill("Riley Test");
  await teammate.getByLabel("Password").fill(PASSWORD);
  await teammate.getByRole("button", { name: "Join" }).click();
  await expect(teammate.getByText("We sent a link to")).toBeVisible();
  // The invitation is used up by now. That must not replace the message.
  await teammate.waitForLoadState("networkidle");
  await expect(teammate.getByText("We sent a link to")).toBeVisible();
});
