import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The preview proxy reaches the dev server as <port>-<sandbox id>.<domain>, and the
// sandbox id changes between environments, so the allowlist is built from the
// platform variables at runtime instead of hardcoding a host.
const previewMode = process.env.BASE44_PREVIEW_MODE === "1";
const sandboxHost = process.env.BASE44_SANDBOX_HOST_DOMAIN;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === "1" },
    allowedHosts: previewMode && sandboxHost ? [`.${sandboxHost}`] : undefined,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "functions/src/**/*.test.ts"],
  },
});
