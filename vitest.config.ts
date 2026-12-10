import { defineConfig } from "vitest/config";
import path from "node:path";

// Suite bloquante : zero reseau (tests/setup.ts). Couverture ciblee sur la logique
// critique — barre >= 80% honnete, non diluee par l'UI.
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: [
      "tests/unit/**/*.test.ts",
      "tests/integration/**/*.test.ts",
      "tests/api/**/*.test.ts",
    ],
    exclude: ["node_modules", ".next", "tests/components/**"],
    setupFiles: ["tests/setup.ts"],
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      reportsDirectory: "docs/artifacts/coverage",
      // Couverture ciblee sur la LOGIQUE PURE (moteurs nutrition et entrainement des phases 2-3).
      // Les services orchestrant la DB sont valides par les tests d'integration PGlite.
      include: ["lib/nutrition/**", "lib/training/**"],
      thresholds: { lines: 80, statements: 80, functions: 80 },
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, ".") },
  },
});
