import { test } from "@playwright/test";
import { addProject, checkPage, unique } from "./helpers";

const PAGES = [
  "/",
  "/leads",
  "/clients",
  "/proposals",
  "/proposals/new",
  "/invoices",
  "/projects",
  "/tasks",
  "/calendar",
  "/team",
  "/account",
  "/help",
  "/settings",
  "/settings/branding",
  "/settings/public-pages",
  "/settings/documents",
  "/settings/backup",
  "/services",
  "/lead-forms",
  "/lead-forms/new",
  "/templates",
  "/portfolio",
  "/contact",
  "/join",
];

for (const path of PAGES) {
  test(`${path} loads, fits the screen and is accessible`, ({ page }) => checkPage(page, path));
}

test("so does the page of a project", async ({ page }) => {
  await addProject(page, unique("Bike configurator"));
  await checkPage(page, page.url());
});
