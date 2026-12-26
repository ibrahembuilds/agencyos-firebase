// Prepares AgencyOS on this computer: starts Supabase in Docker, creates the
// database, and points the app at it. Safe to run again.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fail, localSupabase, run } from "./local-supabase.mjs";

const ENV_FILE = ".env.local";

const docker = spawnSync("docker", ["info"], { stdio: "ignore" });
if (docker.error) fail("Docker isn't installed. Get it at https://docs.docker.com/get-docker/");
if (docker.status !== 0) fail("Docker isn't running. Start it, then run this again.");

// One that is already running keeps the settings it was started with, which an update of
// AgencyOS may have changed. Stopping it keeps the data.
if (localSupabase()) {
  console.log("Supabase is running already. Restarting it, to use the current settings.\n");
  if (!run("npx", ["supabase", "stop"])) fail("Supabase didn't stop. The reason is above.");
}

console.log("Starting Supabase. The first time, this downloads a few GB.\n");
if (!run("npx", ["supabase", "start"])) fail("Supabase didn't start. The reason is above.");

// Brings a database from an earlier version up to date. Does nothing to a new one.
if (!run("npx", ["supabase", "migration", "up"])) fail("The database couldn't be updated.");

const supabase = localSupabase();
if (!supabase) fail("Supabase started, but didn't report its address. Try: npx supabase status");

const settings = `VITE_SUPABASE_URL=${supabase.url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${supabase.key}\n`;
if (!existsSync(ENV_FILE)) {
  writeFileSync(ENV_FILE, settings);
  console.log(`\nWrote ${ENV_FILE}`);
} else if (!readFileSync(ENV_FILE, "utf8").includes(supabase.url)) {
  console.log(`\n${ENV_FILE} points at another Supabase, so I left it alone.`);
  console.log(`To use the local one, replace its contents with:\n\n${settings}`);
}

console.log(`
AgencyOS is ready.

  npm run dev      start it, then open http://localhost:8080 and create your account
  npm run demo     optional: fill it with example data first
  npm run db:stop  stop Supabase and keep your data
`);
