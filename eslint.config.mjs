import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["**/dist/", "**/build/", "**/.wrangler/"]),
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: [
      "scripts/**/*.{js,cjs,mjs}",
      "packages/*/scripts/**/*.{js,cjs,mjs}",
      "eslint.config.mjs",
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["packages/client/public/sw.js"],
    languageOptions: { globals: globals.serviceworker },
  },
);
