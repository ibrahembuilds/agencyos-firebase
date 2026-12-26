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

/** A one-pixel PNG. */
export const IMAGE = {
  name: "image.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
};
