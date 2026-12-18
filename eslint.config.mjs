import presetsNodeTypescriptPrettier from "@cybozu/eslint-config/flat/presets/node-typescript-prettier.js";
import websiteConfig from "./website/eslint.config.mjs";
import featuresConfig from "./features/eslint.config.mjs";

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    ignores: [
      "**/lib",
      "**/dist",
      "**/coverage",
      "**/allure-report",
      "**/allure-results",
      // website package
      "website/.docusaurus",
      "website/build",
      // Auto generated file
      "website/contributors.json",
      "plugin-templates",
    ],
  },
  ...presetsNodeTypescriptPrettier,
  {
    rules: {
      curly: ["error", "all"],
      "func-style": ["error"],

      "@typescript-eslint/no-empty-object-type": "off",

      "@typescript-eslint/no-wrapper-object-types": "off",

      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
        },
      ],

      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
      "n/no-missing-import": "off",
    },
  },
  {
    // scripts/package.json only sets "type": "module", but eslint-plugin-n
    // treats it as a separate package without dependencies. List the root
    // devDependencies that the scripts import, so that other packages are
    // still reported.
    files: ["scripts/**/*.{js,cjs,mjs,ts,cts,mts}"],
    rules: {
      "n/no-extraneous-import": [
        "error",
        { allowModules: ["@octokit/rest", "@yao-pkg/pkg", "rimraf", "zx"] },
      ],
    },
  },
  ...websiteConfig.map((configObject) => ({
    files: ["website/**/*.{js,cjs,mjs,ts,cts,mts,jsx,tsx}"],
    ...configObject,
  })),
  ...featuresConfig.map((configObject) => ({
    files: ["features/**/*.{js,cjs,mjs,ts,cts,mts,jsx,tsx}"],
    ...configObject,
  })),
];
