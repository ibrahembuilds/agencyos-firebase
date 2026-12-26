/// <reference types="vite/client" />

interface Window {
  /** Written by the Docker image at start-up. See public/config.js. */
  AGENCYOS_CONFIG?: Record<string, string | undefined>;
}
