import { createClient } from "@supabase/supabase-js";
import { config, isConfigured } from "./config";
import type { Database } from "./database.types";

// When the configuration is missing, main.tsx shows the setup screen instead of the
// app. The placeholders only keep this module importable until then.
export const supabase = createClient<Database>(
  isConfigured ? config.supabaseUrl : "http://localhost",
  isConfigured ? config.supabaseKey : "not-configured",
);
