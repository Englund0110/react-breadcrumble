import eslint from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  eslint.configs.recommended,
  tseslint.configs.strict,
  tseslint.configs.stylistic,
  globalIgnores([
    "dist/",
    "node_modules/",
    "examples/",
    "docs/dist/",
    "docs/.astro/",
    "docs/node_modules/",
  ]),
);
