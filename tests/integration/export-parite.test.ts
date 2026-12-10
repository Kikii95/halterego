import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Export des tables et colonnes de la parité (ADR-0005 §9), sur un vrai Postgres en mémoire (PGlite).
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { buildExport } = await import("@/lib/server/services/export.service");
const compte = await import("../helpers/compte-parite");

let moi: string;
let autre: string;
interface Ligne {
  [champ: string]: unknown;
}
interface ExportJson {
  exercicesPerso: Ligne[];
  programmesPerso: Ligne[];
  planning: Ligne[];
  stock: Ligne[];
  seancesAProposer: Ligne[];
  seances: Ligne[];
  repas: { source: string; quantiteG: number; pour100g: Ligne }[];
  profil: Ligne;
}
let json: ExportJson;

beforeAll(async () => {
  moi = await compte.remplirCompte(testDb.db as DB, "export-parite@example.com", "aaaaaaaa");
  autre = await compte.remplirCompte(testDb.db as DB, "export-autre@example.com", "bbbbbbbb");
  json = JSON.parse(await buildExport(moi, "json"));
});

afterAll(async () => {
  await testDb.close();
});

describe("export JSON de la parité", () => {
  it("contient les exercices personnels", () => {
    expect(json.exercicesPerso).toHaveLength(1);
    expect(json.exercicesPerso[0]).toMatchObject({ id: "carnet-curl", nom: "Curl fictif", primaires: ["biceps"], materiel: "haltere" });
  });

  it("contient les programmes personnels, document entier", () => {
    expect(json.programmesPerso).toHaveLength(1);
    expect(json.programmesPerso[0]).toMatchObject({ id: "carnet-programme", seancesParSemaine: 1, jours: compte.JOURS_PROGRAMME });
  });

  it("contient le planning", () => {
    expect(json.planning).toEqual([expect.objectContaining({ programmeId: "carnet-programme", jourSemaine: 1, jourId: "haut" })]);
  });

  it("contient le stock", () => {
    expect(json.stock).toHaveLength(1);
    expect(json.stock[0]).toMatchObject({ nom: "Skyr", quantite: "2 pots", categorie: "Laitiers", kcal: 60, proteines: 10.3, unite: null });
  });

  it("contient les séances à proposer avec leur document", () => {
    expect(json.seancesAProposer).toEqual([expect.objectContaining({ id: "ext-1", titre: "Séance externe", contenu: { exercices: ["squat"] } })]);
  });

  it("contient les notes de séance", () => {
    expect(json.seances[0]?.notes).toBe(compte.NOTES);
  });

  it("contient les quatre colonnes nouvelles du profil", () => {
    expect(json.profil).toMatchObject(compte.PROFIL_PARITE);
  });

  it("exporte le repas libre avec glucides et lipides null, jamais 0", () => {
    const libre = json.repas.find((r) => r.source === "libre");
    expect(libre?.pour100g).toEqual({ kcal: 800, proteines: 40, glucides: null, lipides: null });
    expect(libre?.quantiteG).toBe(100);
  });

  it("ne mélange pas les comptes et n'expose aucun identifiant de compte", async () => {
    const jsonAutre = JSON.parse(await buildExport(autre, "json"));
    expect(jsonAutre.stock).toHaveLength(1);
    expect(jsonAutre.stock[0].id).not.toBe(json.stock[0]?.id);
    expect(JSON.stringify(json)).not.toContain(moi);
    expect(JSON.stringify(json)).not.toContain(autre);
  });
});

describe("export CSV de la parité", () => {
  it("porte les rubriques note, planning et stock", async () => {
    const csv = await buildExport(moi, "csv");
    expect(csv).toContain(`"note","carnet-programme/haut","${compte.NOTES}"`);
    expect(csv).toContain('"planning","carnet-programme · jour 1","haut"');
    expect(csv).toContain('"stock","Laitiers · Skyr","2 pots"');
  });
});
