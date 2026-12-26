import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type Locator, type Page } from "@playwright/test";

export const OWNER = { email: "owner@example.com", password: "a-test-password" };

/** A name no other test uses, so that tests can share the database. */
export const unique = (name: string) => `${name} ${Math.random().toString(36).slice(2, 8)}`;

/** Chooses from one of the app's dropdowns. */
export async function choose(scope: Page | Locator, label: string, option: string) {
  const page = "page" in scope ? scope.page() : scope;
  await scope.getByLabel(label).click();
  await page.getByRole("option", { name: option }).click();
}

/** The message that confirms something, or says what went wrong. */
export const message = (page: Page, text: string) =>
  expect(page.locator("[data-sonner-toast]").filter({ hasText: text })).toBeVisible();

/** Picks something from the "…" menu of one thing. */
export async function act(page: Page, name: string, action: string) {
  await page.getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}

/** Someone who isn't signed in, in a browser of their own. */
export async function visitor(browser: Browser) {
  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  return context.newPage();
}

export async function addClient(page: Page, name: string) {
  await page.goto("/clients");
  await page.getByRole("button", { name: "Add client" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Contact name").fill("Alex Example");
  await dialog.getByLabel("Company").fill(name);
  await dialog.getByLabel("Email").fill("alex@example.com");
  await dialog.getByRole("button", { name: "Add client" }).click();
  await expect(page.getByRole("button", { name })).toBeVisible();
}

/** Adds a project and opens its page. */
export async function addProject(page: Page, name: string, client?: string) {
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name").fill(name);
  if (client) await choose(form, "Client", client);
  await form.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

/** Opens a page, and checks that it works for everyone and on every screen. */
export async function checkPage(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (entry) => {
    if (entry.type() === "error") errors.push(entry.text());
  });

  // Without the entrance animation, during which text is still see-through.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Loading…")).toHaveCount(0);

  expect(errors).toEqual([]);
  const tooWide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(tooWide, "pixels wider than the screen").toBeLessThanOrEqual(0);

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join("\n")}`),
  ).toEqual([]);
}

/** A one-pixel PNG. */
export const IMAGE = {
  name: "image.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
};
