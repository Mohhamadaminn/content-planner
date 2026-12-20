import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Inside Docker the backend is reachable by its compose service name.
// The Host header is forwarded unchanged (changeOrigin stays false), so
// Django's DJANGO_ALLOWED_HOSTS must include "localhost".
const backendTarget = process.env.VITE_PROXY_TARGET ?? "http://backend:8000";

export default defineConfig({
  plugins: [react()],
  // node_modules is a root-owned volume in Docker, so keep the cache elsewhere.
  cacheDir: "/tmp/vite-cache",
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: backendTarget },
    },
  },
});
