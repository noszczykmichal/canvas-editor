/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Separate from vite.config.mts so the eslint/checker/sass-dts plugins
// don't run during tests.
export default defineConfig({
  plugins: [react()],
  // Resolves the @/* alias from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/setupTests.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
