import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/leads",
  "/lead-forms",
  "/lead-forms/new",
  "/clients",
  "/proposals",
  "/proposals/new",
  "/projects",
  "/tasks",
  "/calendar",
  "/invoices",
  "/services",
  "/templates",
  "/settings",
  "/help",
  "/portfolio",
  "/contact",
];

for (const path of PAGES) {
  test(`${path} loads, fits the screen and is accessible`, async ({ page }) => {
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
  });
}
