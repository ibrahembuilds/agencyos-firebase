import { expect, test } from "@playwright/test";
import { choose, message, unique, visitor } from "./helpers";

test("a visitor's request becomes a client", async ({ page, browser }) => {
  const service = unique("Website design");
  await page.goto("/services");
  await page.getByRole("button", { name: "Add service" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill(service);
  await form.getByLabel("Price from").fill("2500");
  await form.getByRole("button", { name: "Add service" }).click();
  await expect(page.getByRole("button", { name: service, exact: true })).toBeVisible();

  const name = unique("Casey");
  const company = unique("Willow Yoga");
  const guest = await visitor(browser);
  await guest.goto("/contact");
  await guest.getByRole("checkbox", { name: service }).click();
  await guest.getByLabel("Name").fill(name);
  await guest.getByLabel("Email").fill("casey@example.com");
  await guest.getByLabel("Company").fill(company);
  await guest.getByLabel("Budget from").fill("3000");
  await guest.getByLabel("When do you need it?").fill("2030-05-01");
  await guest.getByLabel("Tell us about your project").fill("We need a timetable.");
  await guest.getByLabel("Attachment").setInputFiles({
    name: "brief.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 the brief"),
  });
  await guest.getByRole("button", { name: "Send request" }).click();
  await expect(guest.getByRole("heading", { name: "Thank you!" })).toBeVisible();

  await page.goto("/leads");
  await page.getByRole("button", { name }).click();
  const lead = page.getByRole("dialog");
  await expect(lead).toContainText(company);
  await expect(lead).toContainText("We need a timetable.");
  await expect(lead).toContainText(service);
  await expect(lead).toContainText("May 1, 2030");

  const [file] = await Promise.all([
    page.waitForEvent("download"),
    lead.getByRole("button", { name: /attachment/i }).click(),
  ]);
  expect(await (await file.createReadStream()).toArray().then(String)).toBe("%PDF-1.4 the brief");

  await lead.getByRole("button", { name: "Convert to client" }).click();
  await page.goto("/clients");
  await expect(page.getByRole("button", { name: company })).toBeVisible();
});

test("a form made with the form builder", async ({ page, browser }) => {
  const title = unique("Quick question");
  await page.goto("/lead-forms/new");
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Dropdown" }).click();
  const questions = page.getByRole("list").getByLabel("Question");
  // Typed key by key, because the old form builder lost the cursor after each one.
  await questions.last().pressSequentially("Size");
  await page.getByLabel("Options").fill("");
  await page.getByLabel("Options").pressSequentially("Small\nVery large\n");
  await page.getByRole("button", { name: "Move Size up" }).click();
  await expect(questions).toHaveCount(4);
  await expect(questions.nth(2)).toHaveValue("Size");
  await page.getByRole("button", { name: "Save form" }).click();
  await message(page, "Form created");

  await page.getByRole("button", { name: `Actions for ${title}` }).click();
  const open = page.getByRole("menuitem", { name: "Open the form" });
  const address = await open.getAttribute("href");
  await page.keyboard.press("Escape");

  const name = unique("Riley");
  const guest = await visitor(browser);
  await guest.goto(address!);
  await guest.getByLabel("Name").fill(name);
  await guest.getByLabel("Email").fill("riley@example.com");
  await guest.getByLabel("Size").selectOption("Very large");
  await guest.getByRole("button", { name: "Submit" }).click();
  await expect(guest.getByRole("heading", { name: "Thank you!" })).toBeVisible();

  const row = page.getByRole("listitem").filter({ hasText: title });
  await row.getByRole("switch").click();
  await expect(row).toContainText("Closed");
  await guest.goto(address!);
  await expect(guest.getByText("Form not found")).toBeVisible();

  await page.goto("/leads");
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("dialog")).toContainText("Very large");
  await choose(page.getByRole("dialog"), "Status", "Contacted");
  await expect(page.getByRole("dialog").getByLabel("Status")).toContainText("Contacted");
});
