import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "content/**/*.test.ts"],
    // Node 25+ ships its own localStorage global, which hides jsdom's; turn it off in test workers.
    poolOptions: { forks: { execArgv: ["--no-experimental-webstorage"] } },
  },
});
