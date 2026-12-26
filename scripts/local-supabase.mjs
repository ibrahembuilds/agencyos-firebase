import { spawnSync } from "node:child_process";

/** Runs a command and shows its output. Returns whether it succeeded. */
export function run(command, args) {
  // npx is a .cmd file on Windows, which only a shell can start.
  const shell = process.platform === "win32";
  return spawnSync(command, args, { stdio: "inherit", shell }).status === 0;
}

/** The address and public key of the local Supabase, or null when it isn't running. */
export function localSupabase() {
  const { status, stdout } = spawnSync("npx", ["supabase", "status", "--output", "json"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (status !== 0) return null;
  const values = JSON.parse(stdout.slice(stdout.indexOf("{"), stdout.lastIndexOf("}") + 1));
  return { url: values.API_URL, key: values.PUBLISHABLE_KEY, mail: values.MAILPIT_URL };
}

export function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}
