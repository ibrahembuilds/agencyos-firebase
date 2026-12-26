function read(name: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (window.AGENCYOS_CONFIG?.[name] || env[name] || "").trim();
}

export const config = {
  supabaseUrl: read("VITE_SUPABASE_URL"),
  // VITE_SUPABASE_ANON_KEY is the name used before Supabase introduced publishable keys.
  supabaseKey: read("VITE_SUPABASE_PUBLISHABLE_KEY") || read("VITE_SUPABASE_ANON_KEY"),
};

export const isConfigured = /^https?:\/\/\S+$/.test(config.supabaseUrl) && !!config.supabaseKey;
