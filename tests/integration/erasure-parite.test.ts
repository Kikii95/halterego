import { readFileSync } from "node:fs";
import { isTable } from "drizzle-orm";
import { getTableConfig, type PgTable } from "drizzle-orm/pg-core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import * as schema from "@/db/schema";

// Effacement des tables et colonnes de la parité (ADR-0005 §9) et garde-fou RGPD, sur PGlite.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { erasureRepository } = await import("@/lib/server/repositories/erasure.repo");
const { buildExport } = await import("@/lib/server/services/export.service");
const { planningRepository } = await import("@/lib/server/repositories/planning.repo");
const { programmePersoRepository } = await import("@/lib/server/repositories/programme-perso.repo");
const { propositionRepository } = await import("@/lib/server/repositories/proposition.repo");
const { stockRepository } = await import("@/lib/server/repositories/stock.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const compte = await import("../helpers/compte-parite");

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = await compte.remplirCompte(testDb.db as DB, "efface-parite@example.com", "cccccccc");
  autre = await compte.remplirCompte(testDb.db as DB, "efface-autre@example.com", "dddddddd");
  await erasureRepository.deleteAllData(moi);
});

afterAll(async () => {
  await testDb.close();
});

describe("effacement de la parité", () => {
  it("vide chaque table nouvelle pour le compte", async () => {
    expect(await programmePersoRepository.listerExercices(moi)).toHaveLength(0);
    expect(await programmePersoRepository.listerProgrammes(moi)).toHaveLength(0);
    expect(await planningRepository.toutLePlanning(moi)).toHaveLength(0);
    expect(await stockRepository.listerStock(moi)).toHaveLength(0);
    expect(await propositionRepository.listerPropositions(moi)).toHaveLength(0);
  });

  it("emporte les notes de séance, le profil et les repas libres", async () => {
    const { seances } = await seanceRepository.toutPourExport(moi);
    expect(seances).toHaveLength(0);
    expect(await profilRepository.findByAccount(moi)).toBeNull();
    expect((await journalRepository.toutPourExport(moi)).lignes).toHaveLength(0);
  });

  it("l'export d'un compte effacé ne contient plus rien de la parité", async () => {
    const json = JSON.parse(await buildExport(moi, "json"));
    expect([json.exercicesPerso, json.programmesPerso, json.planning, json.stock, json.seancesAProposer, json.seances, json.repas]).toEqual([[], [], [], [], [], [], []]);
    expect(json.profil).toBeNull();
  });

  it("laisse l'autre compte intact", async () => {
    expect(await programmePersoRepository.listerExercices(autre)).toHaveLength(1);
    expect(await programmePersoRepository.listerProgrammes(autre)).toHaveLength(1);
    expect(await planningRepository.toutLePlanning(autre)).toHaveLength(1);
    expect(await stockRepository.listerStock(autre)).toHaveLength(1);
    expect(await propositionRepository.listerPropositions(autre)).toHaveLength(1);
    expect((await seanceRepository.toutPourExport(autre)).seances[0]?.notes).toBe(compte.NOTES);
    expect(await profilRepository.findByAccount(autre)).toMatchObject(compte.PROFIL_PARITE);
    expect((await journalRepository.toutPourExport(autre)).lignes).toHaveLength(1);
  });
});

// Garde-fou : la liste des tables vient du schéma. Une table portant `account_id` qui n'est ni dans l'export ni
// dans l'effacement, hors exceptions écrites ici, fait échouer ce test.
const SANS_EXPORT = new Set(["passkey", "pushSubscription"]);
const GARDEE_A_L_EFFACEMENT = new Set(["passkey", "consentRecord"]);

function tablesDeCompte(): string[] {
  return Object.entries(schema)
    .filter(([, v]) => isTable(v) && getTableConfig(v as PgTable).columns.some((c) => c.name === "account_id"))
    .map(([nom]) => nom);
}

const lire = (chemin: string) => readFileSync(chemin, "utf8");
const motEntier = (texte: string, nom: string) => new RegExp(`\\b${nom}\\b`).test(texte);

// Le texte de l'export : le service, son module de parité et chaque dépôt qu'ils importent.
function texteExport(): string {
  const fichiers = ["lib/server/services/export.service.ts", "lib/server/services/export-parite.ts"].map(lire);
  const depots = fichiers.flatMap((f) => [...f.matchAll(/repositories\/([\w-]+\.repo)"/g)].map((m) => lire(`lib/server/repositories/${m[1]}.ts`)));
  return [...fichiers, ...depots].join("\n");
}

describe("garde-fou : aucune table de compte oubliée", () => {
  it("le schéma liste bien les tables de la parité", () => {
    expect(tablesDeCompte()).toEqual(expect.arrayContaining(["exercicePerso", "programmePerso", "planningJour", "produitStock", "seanceAProposer"]));
  });

  it("chaque table portant account_id est dans l'export", () => {
    const texte = texteExport();
    const oubliees = tablesDeCompte().filter((t) => !SANS_EXPORT.has(t) && !motEntier(texte, t));
    expect(oubliees).toEqual([]);
  });

  it("chaque table portant account_id est effacée", () => {
    const texte = lire("lib/server/repositories/erasure.repo.ts");
    const oubliees = tablesDeCompte().filter((t) => !GARDEE_A_L_EFFACEMENT.has(t) && !new RegExp(`delete\\(${t}\\)`).test(texte));
    expect(oubliees).toEqual([]);
  });

  it("détecte une table oubliée : le même contrôle échoue sur un texte sans elle", () => {
    expect(motEntier("exercicePerso", "produitStock")).toBe(false);
    expect(new RegExp("delete\\(seanceAProposer\\)").test("delete(serie)")).toBe(false);
  });
});
