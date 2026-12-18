import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import stylistic from "@stylistic/eslint-plugin";
import css from "@eslint/css";
import { tailwind4 } from "tailwind-csstree";
import local from "./eslint/index.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["e2e/**/*.e2e.ts"],
    languageOptions: { parserOptions: { projectService: true } },
    rules: { "@typescript-eslint/no-floating-promises": "error" },
  },
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    plugins: { local },
    rules: { curly: ["error", "all"], "local/jsx-return-parens": "error", "local/switch-case-braces": "error" },
  },
  {
    files: ["app/**/*.tsx", "components/**/*.tsx", "mdx-components.tsx"],
    rules: {
      "local/component-function-declaration": "error",
      "local/component-local-arrow-function": "error",
      "local/component-props-interface": "error",
      "local/component-props-placement": "error",
      "local/no-inline-event-handlers": "error",
      "local/no-nested-components": "error",
      "local/no-nested-props-destructuring": "error",
      "local/react-import-first": "error",
      "local/react-import-group-spacing": "error",
      "local/type-import-first": "error",
      "local/tailwind-duration": "error",
      "local/tailwind-font-size": "error",
      "local/tailwind-breakpoint": "error",
      "local/tailwind-color": "error",
      "local/tailwind-radius": "error",
      "local/tailwind-arbitrary-value": "error",
      "@typescript-eslint/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
    },
  },
  {
    files: ["**/*.css"],
    plugins: { css },
    extends: ["css/recommended"],
    language: "css/css",
    languageOptions: { customSyntax: tailwind4 },
  },
  {
    files: ["app/layout.tsx"],
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/list-style": ["error", {
        overrides: {
          "()": "off",
          "[]": "off",
          "{}": "off",
          "<>": "off",
          ObjectExpression: { singleLine: { spacing: "always", maxItems: 1 } },
        },
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    "app/styles/vendor/**/*.css",
    "components/ui/**",
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "**/.next-e2e/**",
    "out/**",
    "build/**",
    "storybook-static/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
