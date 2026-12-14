import { getTableColumns } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 6 : après un vrai usage (import, séance, repas, stock, cible), l'export dit tout et l'effacement vide tout.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const schema = await import("@/db/schema");
const { buildExport } = await import("@/lib/server/services/export.service");
const { wipeUserData } = await import("@/lib/server/services/erasure.service");
const { importer } = await import("@/lib/server/services/import-carnet.service");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const edition = await import("@/lib/server/services/programmes-edition.service");
const journal = await import("@/lib/server/services/journal-ecriture.service");
const stock = await import("@/lib/server/services/stock.service");
const profils = await import("@/lib/server/services/profil.service");
const { ecrireProposition } = await import("@/lib/server/services/propositions.service");
const { creerCompte, decompter } = await import("../helpers/compte-import");
const { jeuNormal } = await import("../unit/import-carnet-fabrique");

const MAINTENANT = new Date("2026-12-09T20:00:00.000Z");
const EXPORTE_A = "2026-12-10T08:00:00.000Z";
const NOTES = "Genou gauche raide, charge réduite";
const suffixe = (n: number) => String(n).padStart(12, "0");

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
  repas: { source: string; pour100g: Ligne }[];
  profil: Ligne | null;
}

let moi: string;
let autre: string;

async function usage(compte: string, graine: string) {
  await importer(compte, jeuNormal(), { reprendreCible: true });
  await edition.creerExercicePerso(compte, { id: `perso-gainage-${graine}`, nom: "Gainage", primaires: ["abdominaux"], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" });
  await edition.creerProgrammePerso(compte, {
    id: `perso-prog-${graine}`,
    nom: "Programme d'usage",
    description: "Fictif",
    seancesParSemaine: 1,
    jours: [{ jourId: "a", nom: "A", creneaux: [{ exerciceId: "squat", series: 3, repsMin: 5, repsMax: 8, superset: "A", variante: { exerciceId: "presse-cuisses" } }] }],
  });
  const seance = { id: `aaaaaaaa-aaaa-4aaa-8aaa-${suffixe(Number(graine))}`, programmeId: `perso-prog-${graine}`, jourId: "a", debutA: "2026-12-08T17:00:00.000Z" };
  const serie = { id: `bbbbbbbb-bbbb-4bbb-8bbb-${suffixe(Number(graine))}`, exerciceId: "squat", position: 0, numero: 1, chargeKg: 100, reps: 5, faiteA: "2026-12-08T17:05:00.000Z" };
  await ecriture.enregistrerSerie(compte, { seance, serie }, MAINTENANT);
  await ecriture.ecrireNotes(compte, { seanceId: seance.id, notes: NOTES });
  await journal.ajouterRepasLibre(compte, { id: `cccccccc-cccc-4ccc-8ccc-${suffixe(Number(graine))}`, jour: "2026-12-09", repas: "midi", nom: "Plat libre", kcal: 800, proteines: 40 }, MAINTENANT);
  await stock.ajouterProduit(compte, { id: `dddddddd-dddd-4ddd-8ddd-${suffixe(Number(graine))}`, nom: "Skyr usage", quantite: "2 pots", categorie: "Produits laitiers", kcal: 60, proteines: 10.3, unite: null });
  await ecrireProposition(compte, { id: `fiche-${graine}`, titre: "Fiche d'usage", contenu: { blocs: [{ nom: "Séance", ex: [{ n: "Squat", series: "3 × 8" }] }] } });
  await profils.reglerCibleManuelle(compte, { kcalManuelle: 2700, proteinesManuellesG: 130, bonusSeanceKcal: 200 });
  await profils.reglerTourBras(compte, { tourBrasCm: 36.5 });
}

beforeAll(async () => {
  moi = await creerCompte(testDb.db as DB, "recette-rgpd@example.com");
  autre = await creerCompte(testDb.db as DB, "recette-rgpd-autre@example.com");
  await usage(moi, "1");
  await usage(autre, "2");
});
afterAll(async () => {
  await testDb.close();
});

const exporter = async (compte: string): Promise<ExportJson> => JSON.parse(await buildExport(compte, "json", EXPORTE_A));
const colonnes = (table: Parameters<typeof getTableColumns>[0]) => Object.keys(getTableColumns(table)).filter((c) => c !== "accountId");

describe("recette 6 : export", () => {
  it("porte chaque table nouvelle, avec chacune de ses colonnes", async () => {
    const json = await exporter(moi);
    const tables: [Ligne[], Parameters<typeof getTableColumns>[0]][] = [
      [json.exercicesPerso, schema.exercicePerso],
      [json.programmesPerso, schema.programmePerso],
      [json.planning, schema.planningJour],
      [json.stock, schema.produitStock],
      [json.seancesAProposer, schema.seanceAProposer],
    ];
    for (const [lignes, table] of tables) {
      expect(lignes.length).toBeGreaterThan(0);
      for (const colonne of colonnes(table)) expect(Object.keys(lignes[0] ?? {}), colonne).toContain(colonne);
    }
  });

  it("porte les colonnes nouvelles des tables existantes : notes, profil, repas libre sans glucides inventés", async () => {
    const json = await exporter(moi);
    expect(json.seances.some((s) => s.notes === NOTES)).toBe(true);
    expect(json.profil).toMatchObject({ kcalManuelle: 2700, proteinesManuellesG: 130, bonusSeanceKcal: 200, tourBrasCm: 36.5 });
    expect(json.repas.find((r) => r.source === "libre")?.pour100g).toMatchObject({ glucides: null, lipides: null });
  });

  it("garde le superset et la variante dans le document du programme, et ne fuit ni l'autre compte ni un identifiant de compte", async () => {
    const texte = await buildExport(moi, "json", EXPORTE_A);
    expect(texte).toContain('"superset": "A"');
    expect(texte).toContain("presse-cuisses");
    expect(texte).not.toContain("perso-prog-2");
    expect(texte).not.toContain(autre);
    expect(texte).not.toContain(moi);
  });
});

describe("recette 6 : effacement", () => {
  it("vide tout pour le compte, y compris l'export, sans toucher le second compte", async () => {
    const avantAutre = await buildExport(autre, "json", EXPORTE_A);
    const comptesAutre = await decompter(testDb.db as DB, autre);
    expect((await decompter(testDb.db as DB, moi)).seances).toBeGreaterThan(0);
    await wipeUserData(moi);
    expect(Object.values(await decompter(testDb.db as DB, moi)).every((n) => n === 0)).toBe(true);
    const json = await exporter(moi);
    expect([json.exercicesPerso, json.programmesPerso, json.planning, json.stock, json.seancesAProposer, json.seances, json.repas]).toEqual([[], [], [], [], [], [], []]);
    expect(json.profil).toBeNull();
    expect(await buildExport(autre, "json", EXPORTE_A)).toBe(avantAutre);
    expect(await decompter(testDb.db as DB, autre)).toEqual(comptesAutre);
  });

  it("un second effacement est sans effet", async () => {
    await expect(wipeUserData(moi)).resolves.toBeUndefined();
  });
});
