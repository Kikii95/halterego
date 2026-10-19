import { describe, expect, it } from "vitest";
// Module JS partage avec scripts/migrate-deploy.mjs.
import { migrationsDestructives, operationsDestructives } from "../../scripts/migrations-additives.mjs";

describe("migrations additives (ADR-0003)", () => {
  it("toutes les migrations du depot sont additives", async () => {
    expect(await migrationsDestructives("db/migrations")).toEqual([]);
  });

  it("repere une suppression ou un renommage", () => {
    expect(operationsDestructives('ALTER TABLE "weigh_in" DROP COLUMN "kg";')).toContain("suppression");
    expect(operationsDestructives('ALTER TABLE "a" RENAME TO "b";')).toContain("renommage");
  });
});
