import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Quality Shield + couches imposees :
// - taille fichier <= 300 lignes, fonctions logiques <= 50
// - composant React <= 150 lignes
// - acces DB interdit hors repositories (jamais d'import db/drizzle dans app/**)
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "react/no-unescaped-entities": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["lib/**/*.{ts,tsx}", "app/**/*.{ts,tsx}", "db/**/*.ts", "scripts/**/*.ts", "components/**/*.{ts,tsx}", "core/**/*.ts"],
    rules: {
      "max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["components/**/*.tsx", "app/**/*.tsx"],
    rules: {
      "max-lines": ["warn", { max: 150, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["lib/**/*.ts", "app/api/**/*.ts", "scripts/**/*.ts", "db/**/*.ts", "core/**/*.ts"],
    rules: {
      "max-lines-per-function": [
        "warn",
        { max: 50, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
    },
  },
  {
    files: ["app/**/*.{ts,tsx}", "lib/server/mcp/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/db/*",
                "@/db",
                "drizzle-orm",
                "drizzle-orm/*",
                "postgres",
                "@/lib/server/repositories",
                "@/lib/server/repositories/*",
              ],
              allowTypeImports: true,
              message:
                "Acces DB interdit dans app/** et lib/server/mcp/** — passer par lib/server/services puis lib/server/repositories.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "db/migrations/**",
    "coverage/**",
    "docs/artifacts/**",
    "design/carnet-muscu/**",
    ".claude/**",
    "components/ui/**",
  ]),
]);

export default eslintConfig;
