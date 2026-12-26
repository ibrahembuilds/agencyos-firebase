import { defineConfig, devices } from "@playwright/test";
import { localSupabase } from "./scripts/local-supabase.mjs";

const local = localSupabase();
if (!local) throw new Error("The local Supabase isn't running. Start it with: npm run setup");

const baseURL = "http://localhost:8080";
const owner = { storageState: "e2e/.auth/owner.json" };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, actionTimeout: 7_000, navigationTimeout: 15_000, trace: "retain-on-failure" },
  metadata: { mailUrl: local.mail, supabaseUrl: local.url, supabaseKey: local.key },

  projects: [
    { name: "setup", testMatch: "owner.setup.ts" },
    {
      name: "app",
      testIgnore: ["owner.setup.ts", "account.spec.ts"],
      dependencies: ["setup"],
      fullyParallel: true,
      use: { ...devices["Desktop Chrome"], ...owner },
    },
    {
      name: "phone",
      testMatch: "pages.spec.ts",
      dependencies: ["setup"],
      use: { ...devices["Pixel 7"], ...owner },
    },
    // Signing out and changing the password end every session, so this goes last.
    {
      name: "account",
      testMatch: "account.spec.ts",
      dependencies: ["app", "phone"],
      use: devices["Desktop Chrome"],
    },
  ],

  // Always a server of its own: one that is already running may use someone's real data.
  webServer: {
    command: "npm run build && npm run preview",
    url: baseURL,
    reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: local.url, VITE_SUPABASE_PUBLISHABLE_KEY: local.key },
  },
});
