const tseslint = require("typescript-eslint");
const nextPlugin = require("@next/eslint-plugin-next");

const config = [
  {
    ignores: [".next", "node_modules", "dist", "eslint.config.cjs"],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: {
      "@next/next": nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs["core-web-vitals"].rules,
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-empty": "warn",
      "prefer-const": "warn",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
];

module.exports = config;
