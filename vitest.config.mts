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
    coverage: {
      provider: "v8",
      // Listing the sources also reports files no test imports.
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.{test,spec}.{ts,tsx}",
        "src/setupTests.ts",
        "src/main.tsx",
        "src/**/*.d.ts",
      ],
      reporter: ["text", "html"],
    },
  },
});
