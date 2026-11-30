import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import { configs, plugins } from "eslint-config-airbnb-extended";
import prettierConfig from "eslint-config-prettier";
import prettierPlugin from "eslint-plugin-prettier";
import globals from "globals";

export default defineConfig([
  globalIgnores(["build", "**/*.d.ts"]),

  // Airbnb (via the community flat-config port) for JS, React and TypeScript.
  js.configs.recommended,
  plugins.stylistic,
  plugins.importX,
  ...configs.base.recommended,
  plugins.react,
  plugins.reactHooks,
  plugins.reactA11y,
  ...configs.react.recommended,
  plugins.typescriptEslint,
  ...configs.base.typescript,
  ...configs.react.typescript,

  {
    name: "project/settings",
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // Redux Toolkit reducers may mutate their draft state.
      "no-param-reassign": [
        "error",
        { props: true, ignorePropertyModificationsFor: ["state"] },
      ],
      // React 17+ JSX transform: no React import needed.
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
      "react/jsx-props-no-spreading": "warn",
      "react/function-component-definition": "off",
      "react/require-default-props": "off",
      "jsx-a11y/label-has-associated-control": [
        "error",
        {
          labelAttributes: ["htmlFor"],
          controlComponents: ["Input", "Select"],
          assert: "both",
          depth: 3,
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "import-x/no-extraneous-dependencies": [
        "error",
        {
          devDependencies: [
            "*.config.{js,mjs,ts,mts}",
            "src/setupTests.ts",
            "src/**/*.{test,spec}.{ts,tsx}",
          ],
        },
      ],
    },
  },

  // Prettier last: it turns off the formatting rules above and reports
  // formatting differences as errors (options come from .prettierrc).
  prettierConfig,
  {
    name: "project/prettier",
    plugins: { prettier: prettierPlugin },
    rules: { "prettier/prettier": "error" },
  },
]);
