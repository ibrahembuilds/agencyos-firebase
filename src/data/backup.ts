import { downloadFile } from "@/lib/browser";
import { today } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import { fetchAll } from "./crud";

const TABLES = [
  "profiles",
  "members",
  "clients",
  "client_activity",
  "leads",
  "lead_services",
  "services",
  "projects",
  "project_images",
  "tasks",
  "comments",
  "events",
  "invoices",
  "forms",
  "templates",
  "proposals",
  "notifications",
  "portfolio_views",
] as const;

/** Downloads every record as JSON. Uploaded files are not included, only their addresses. */
export async function downloadBackup() {
  const data = await Promise.all(
    TABLES.map(async (table) => [
      table,
      await fetchAll<unknown>((from, to) =>
        supabase
          .from(table)
          .select()
          .order(table === "members" ? "user_id" : "id")
          .range(from, to),
      ),
    ]),
  );
  const backup = {
    exported_at: new Date().toISOString(),
    format: "agencyos-backup-v1",
    data: Object.fromEntries(data),
  };
  downloadFile(
    `agencyos-backup-${today()}.json`,
    JSON.stringify(backup, null, 2),
    "application/json",
  );
}
