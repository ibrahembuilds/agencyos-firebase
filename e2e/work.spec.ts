import { expect, test } from "@playwright/test";
import { act, addClient, addProject, choose, IMAGE, message, unique, visitor } from "./helpers";

test("from a client to a paid invoice", async ({ page }) => {
  const client = unique("Harbor Coffee");
  const project = unique("Online shop");
  await addClient(page, client);

  await addProject(page, project, client);

  await page.goto("/invoices");
  const form = page.getByRole("dialog");
  await page.getByRole("button", { name: "New invoice" }).first().click();
  await choose(form, "Project", project);
  await expect(form.getByLabel("Client")).toContainText(client);
  const number = await form.getByLabel("Invoice number").inputValue();
  expect(number).toMatch(/^INV-\d{4}-\d{4}$/);
  await form.getByLabel("Amount").fill("1250.50");
  await form.getByLabel("Due date").fill("2020-01-31");
  await form.getByRole("button", { name: "Create invoice" }).click();

  const row = page.getByRole("listitem").filter({ hasText: number });
  await expect(row).toContainText("$1,250.50");
  await expect(row).toContainText("Overdue");
  await expect(row).toContainText("Due Jan 31, 2020");
  await act(page, number, "Mark as paid");
  await expect(row).toContainText("Paid");

  await row.getByRole("link", { name: number, exact: true }).click();
  await expect(page.getByText("Total paid")).toBeVisible();
  await expect(page.getByText(client)).toBeVisible();
});

test("tasks", async ({ page }) => {
  const task = unique("Write the texts");
  await page.goto("/tasks");
  await page.getByRole("button", { name: "Add task" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Task").fill(task);
  await form.getByLabel("Due date").fill("2030-03-01");
  await form.getByRole("button", { name: "Add task" }).click();

  const row = page.getByRole("listitem").filter({ hasText: task });
  await expect(row).toContainText("Due Mar 1, 2030");
  await row.getByRole("checkbox").click();
  await expect(row.getByRole("checkbox")).toBeChecked();
  await page.reload();
  await expect(row.getByRole("checkbox")).toBeChecked();

  await act(page, task, "Delete");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
});

test("the calendar shows an event on its day", async ({ page }) => {
  const title = unique("Design review");
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Add event" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill(title);
  await form.getByRole("button", { name: "Add event" }).click();
  // Once under today, once under "Coming up".
  await expect(page.getByText(title)).toHaveCount(2);

  const moved = unique("Design review");
  await page
    .getByRole("button", { name: `Actions for ${title}` })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await form.getByLabel("Title").fill(moved);
  await form.getByLabel("Date").fill("2020-02-03");
  await form.getByRole("button", { name: "Save event" }).click();
  // Neither today nor still to come.
  await expect(page.getByText(title)).toHaveCount(0);
  await expect(page.getByText(moved)).toHaveCount(0);
});

test("a proposal keeps what was written", async ({ page }) => {
  const client = unique("Fern & Field");
  await addClient(page, client);
  await page.goto("/proposals/new");
  await choose(page, "Client or lead", client);

  await page.getByLabel("Title").fill("A new website");
  await page.getByLabel("Item 1 description").fill("Design");
  await page.getByLabel("Item 1 price").fill("0.5");
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Item 2 description").fill("Development");
  await page.getByLabel("Item 2 price").fill("6000");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await message(page, "Proposal saved");
  await expect(page).toHaveURL(/\/proposals\/[\da-f-]{36}$/);

  await page.reload();
  await expect(page.getByLabel("Item 1 price")).toHaveValue("0.5");
  await expect(page.getByText("$6,000.50")).toBeVisible();
});

test("the portfolio shows chosen projects, and nothing private", async ({ page, browser }) => {
  const shown = unique("Bike configurator");
  const hidden = unique("Secret project");
  await page.goto("/projects");
  for (const name of [shown, hidden]) {
    await page.getByRole("button", { name: "New project" }).first().click();
    const form = page.getByRole("dialog");
    await form.getByLabel("Name").fill(name);
    await form.getByLabel("Budget").fill("98765");
    await form.getByLabel("Notes").fill("For our eyes only");
    if (name === shown) {
      await form.getByLabel("Show in portfolio").click();
      await form.getByLabel("Portfolio description").fill("Build a bike in your browser.");
    }
    await form.getByRole("button", { name: "Create project" }).click();
    await expect(form).toHaveCount(0);
  }

  await page.getByRole("link", { name: shown }).click();
  await page.getByRole("button", { name: /Images/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Caption for the next image").fill("The first sketch");
  await dialog.getByLabel("Choose an image").setInputFiles(IMAGE);
  await expect(dialog.locator("img")).toBeVisible();

  const guest = await visitor(browser);
  const received: string[] = [];
  guest.on("response", async (response) => {
    if (response.url().includes("/rest/")) received.push(await response.text().catch(() => ""));
  });
  await guest.goto("/portfolio");
  await guest.getByRole("button", { name: shown }).click();
  await expect(guest.getByRole("dialog")).toContainText("Build a bike in your browser.");
  await expect(guest.getByRole("img", { name: "The first sketch" })).toBeVisible();
  await expect(guest.getByText(hidden)).toHaveCount(0);
  // Not even in what the browser was sent.
  expect(received.join()).toContain(shown);
  expect(received.join()).not.toMatch(/98765|For our eyes only|Secret project/);

  await page.reload();
  await expect(page.getByText("1 portfolio view.")).toBeVisible();
});
