import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, "");
  const apiTarget = env.API_PROXY_TARGET ?? "http://localhost:3000";
  return {
    root,
    plugins: [react()],
    server: {
      host: "0.0.0.0",
      proxy: {
        "/auth": apiTarget,
        "/tasks": apiTarget,
        "/health": apiTarget
      }
    },
    build: {
      outDir: "../task-manager-api/dist/frontend",
      emptyOutDir: true
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test-setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      coverage: {
        provider: "v8",
        include: ["src/**/*.{ts,tsx}"],
        exclude: ["src/main.tsx", "src/test-setup.ts", "src/**/*.test.{ts,tsx}"],
        thresholds: { lines: 80 }
      }
    }
  };
});
