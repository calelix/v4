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
    files: ["{app,components,hooks,lib,e2e}/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-floating-promises": ["error", { ignoreVoid: false }],
      "@typescript-eslint/no-misused-promises": "error",
    },
  },
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    plugins: { local },
    rules: {
      curly: ["error", "all"],
      "local/jsx-return-parens": "error",
      "local/switch-case-braces": "error",
      "import/order": ["error", {
        groups: ["builtin", "external", "internal", "parent", ["sibling", "index"]],
        pathGroups: [
          { pattern: "{react,react/**,react-dom,react-dom/**}", group: "external", position: "before" },
          { pattern: "{next,next/**}", group: "external", position: "before" },
          { pattern: "@/**", group: "internal" },
        ],
        pathGroupsExcludedImportTypes: ["builtin"],
        distinctGroup: true,
        "newlines-between": "always",
      }],
    },
  },
  {
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='style']",
          message: "Use CSS classes instead of inline styles.",
        },
        {
          selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value='style']",
          message: "Use CSS classes instead of setting an inline style attribute.",
        },
      ],
    },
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
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parserOptions: { projectService: { allowDefaultProject: [".storybook/main.ts"] } } },
    plugins: { "@stylistic": stylistic },
    rules: {
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      "local/prefer-named-condition": "warn",
      "local/public-functions-first": "error",
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: ["return", "continue"] },
        { blankLine: "always", prev: ["var", "let", "const"], next: ["if", "for", "while", "do", "switch", "try"] },
      ],
      "no-nested-ternary": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    "**/.agents/**",
    "docs/**",
    "dist/**",
    "coverage/**",
    "app/_internal/styles/vendor/**/*.css",
    "components/ui/**",
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "**/.next-e2e/**",
    "out/**",
    "build/**",
    "storybook-static/**",
    "next-env.d.ts",
    "cloudflare/moments/worker-configuration.d.ts",
    "cloudflare/diary/worker-configuration.d.ts",
  ]),
]);

export default eslintConfig;
