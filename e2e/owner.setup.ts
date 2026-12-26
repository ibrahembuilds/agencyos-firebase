import { expect, test } from "@playwright/test";
import { OWNER } from "./helpers";

test("the first visitor sets up the agency", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Set up AgencyOS" }),
    "These tests need an empty database. Empty it with: npm run db:reset",
  ).toBeVisible();

  await page.getByLabel("Your name").fill("Robin Example");
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill(OWNER.password);
  await page.getByRole("button", { name: "Create owner account" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.context().storageState({ path: "e2e/.auth/owner.json" });
});
