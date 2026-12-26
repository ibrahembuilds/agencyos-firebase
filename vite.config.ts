import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 8080, strictPort: true },
  preview: { port: 8080, strictPort: true },
  // Supabase, React and the router are needed on every page (about 185 kB compressed).
  build: { chunkSizeWarningLimit: 700 },
  test: { include: ["src/**/*.test.ts"] },
});
