import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Journal alimentaire sur un vrai Postgres en mémoire (PGlite) ; Open Food Facts est simulé et ses appels comptés.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});
const off = vi.hoisted(() => ({ appels: 0 }));
vi.mock("@/lib/server/off-client", () => ({
  chercherProduitsOff: async () => {
    off.appels += 1;
    return [
      { code: "3033490004743", product_name_fr: "Skyr", brands: ["Danone"], serving_quantity: 140, nutriments: { "energy-kcal_100g": 48, proteins_100g: 7, carbohydrates_100g: 3, fat_100g: 0.1 } },
      { code: "123456789", product_name_fr: "Sans macros", nutriments: { "energy-kcal_100g": 48 } },
    ];
  },
}));

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { erasureRepository } = await import("@/lib/server/repositories/erasure.repo");
const ecriture = await import("@/lib/server/services/journal-ecriture.service");
const lecture = await import("@/lib/server/services/journal.service");
const aliments = await import("@/lib/server/services/aliments.service");
const { buildExport } = await import("@/lib/server/services/export.service");

// 12 h 15 à Paris : le repas proposé est le midi.
const MAINTENANT = new Date("2026-10-21T10:15:00.000Z");
const JOUR = "2026-10-21";
const HIER = "2026-10-20";
const id = (n: number) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, "0")}`;
const riz = (n: number, repas = "midi", jour = JOUR, quantiteG = 200) => ({ id: id(n), jour, repas, source: "ciqual", ref: "9104", quantiteG });

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
});

afterAll(async () => {
  await testDb.close();
});

describe("lignes du journal", () => {
  it("une ligne envoyée deux fois n'en crée qu'une, aux valeurs relues dans Ciqual", async () => {
    await ecriture.ajouterLigne(moi, riz(1), MAINTENANT);
    await ecriture.ajouterLigne(moi, { ...riz(1), quantiteG: 999 }, MAINTENANT);
    const j = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(j.lignes).toHaveLength(1);
    expect(j.lignes[0]).toMatchObject({ nom: "Riz blanc, cuit, sans sel ajouté", quantiteG: 200, pour100: { kcal: 155 } });
    expect(Math.round(j.total.kcal)).toBe(310);
    expect(j.repasPropose).toBe("midi");
  });

  it("refuse demain, le mois dernier, un aliment inconnu", async () => {
    await expect(ecriture.ajouterLigne(moi, riz(2, "midi", "2026-10-22"), MAINTENANT)).rejects.toThrow("à venir");
    await expect(ecriture.ajouterLigne(moi, riz(2, "midi", "2026-09-01"), MAINTENANT)).rejects.toThrow("30 derniers jours");
    await expect(ecriture.ajouterLigne(moi, { ...riz(2), ref: "1" }, MAINTENANT)).rejects.toThrow("introuvable");
    await expect(ecriture.ajouterLigne(moi, { ...riz(2), quantiteG: 0 }, MAINTENANT)).rejects.toThrow("Quantité nulle");
  });

  it("corriger ou retirer la ligne d'un autre compte est interdit", async () => {
    await expect(ecriture.modifierQuantite(autre, { id: id(1), quantiteG: 10 })).rejects.toThrow("autre compte");
    await expect(ecriture.supprimerLigne(autre, { id: id(1) })).rejects.toThrow("autre compte");
    await ecriture.modifierQuantite(moi, { id: id(1), quantiteG: 250 });
    expect((await lecture.getJournee(moi, JOUR, MAINTENANT)).lignes[0]?.quantiteG).toBe(250);
  });
});

describe("saisie rapide", () => {
  it("copier hier ne remplit que les repas vides, et un double tap ne double rien", async () => {
    await ecriture.ajouterLigne(moi, riz(10, "matin", HIER, 80), MAINTENANT);
    await ecriture.ajouterLigne(moi, riz(11, "midi", HIER, 300), MAINTENANT);
    await ecriture.ajouterLigne(moi, riz(12, "soir", HIER, 150), MAINTENANT);
    const j = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(j.hier).toMatchObject({ matin: { nb: 1, kcal: 124 }, midi: { nb: 1 }, collation: { nb: 0, kcal: 0 } });
    expect(await ecriture.copierHier(moi, { jour: JOUR, repas: "matin" }, MAINTENANT)).toBe(1);
    expect(await ecriture.copierHier(moi, { jour: JOUR, repas: "matin" }, MAINTENANT)).toBe(0);
    expect(await ecriture.copierHier(moi, { jour: JOUR, repas: null }, MAINTENANT)).toBe(1);
    const apres = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(apres.lignes.map((l) => `${l.repas}:${l.quantiteG}`)).toEqual(["midi:250", "matin:80", "soir:150"]);
  });

  it("récents : un aliment une fois, avec sa dernière quantité ; navigation bornée", async () => {
    const j = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(j.recents).toHaveLength(1);
    expect(j.recents[0]).toMatchObject({ ref: "9104", derniereQuantiteG: 150 });
    expect(j).toMatchObject({ precedent: HIER, suivant: null });
    expect((await lecture.getJournee(moi, "2027-01-01", MAINTENANT)).jour).toBe(JOUR);
    expect((await lecture.getJournee(moi, "2020-01-01", MAINTENANT)).precedent).toBeNull();
  });

  it("favoris : basculer ajoute puis retire", async () => {
    expect(await ecriture.basculerFavori(moi, { source: "ciqual", ref: "9104" })).toBe(true);
    expect((await lecture.getJournee(moi, JOUR, MAINTENANT)).favoris.map((f) => f.nom)).toEqual(["Riz blanc, cuit, sans sel ajouté"]);
    expect(await ecriture.basculerFavori(moi, { source: "ciqual", ref: "9104" })).toBe(false);
    expect(await ecriture.basculerFavori(moi, { source: "ciqual", ref: "9104" })).toBe(true);
  });
});

describe("aliments", () => {
  it("un aliment perso passe en tête de la recherche, et reste à son compte", async () => {
    const perso = await aliments.creerAlimentPerso(moi, { nom: "Riz au lait maison", kcal: 130, proteines: 4, glucides: 22, lipides: 3, portionG: 180 });
    expect((await aliments.rechercherAliments(moi, "riz"))[0]?.ref).toBe(perso.ref);
    expect((await aliments.rechercherAliments(autre, "riz"))[0]?.source).toBe("ciqual");
    await expect(ecriture.ajouterLigne(autre, { ...riz(20), source: "perso", ref: perso.ref }, MAINTENANT)).rejects.toThrow("introuvable");
    await expect(aliments.creerAlimentPerso(moi, { nom: "x", kcal: 100, proteines: 60, glucides: 50, lipides: 0, portionG: null })).rejects.toThrow("100 g de macros");
  });

  it("Open Food Facts : un appel, puis le cache ; le produit trouvé se note", async () => {
    const premier = await aliments.rechercherOpenFoodFacts("Skyr", MAINTENANT);
    const second = await aliments.rechercherOpenFoodFacts("  skyr ", MAINTENANT);
    expect(off.appels).toBe(1);
    expect(premier.map((a) => a.nom)).toEqual(["Skyr"]);
    expect(second).toEqual(premier);
    await ecriture.ajouterLigne(moi, { id: id(30), jour: JOUR, repas: "collation", source: "off", ref: "3033490004743", quantiteG: 140 }, MAINTENANT);
    const j = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(j.lignes.find((l) => l.source === "off")?.pour100.kcal).toBe(48);
  });
});

describe("pesée et RGPD", () => {
  it("une pesée par jour, la dernière remplace", async () => {
    await ecriture.enregistrerPesee(moi, { jour: JOUR, poidsKg: 75.4 }, MAINTENANT);
    await ecriture.enregistrerPesee(moi, { jour: JOUR, poidsKg: 75.1 }, MAINTENANT);
    await expect(ecriture.enregistrerPesee(moi, { jour: JOUR, poidsKg: 12 }, MAINTENANT)).rejects.toThrow("Au moins");
    const r = await lecture.getResumeDuJour(moi, MAINTENANT);
    expect(r).toMatchObject({ jour: JOUR, peseeKg: 75.1, nbLignes: 4 });
  });

  it("l'export porte le journal, l'effacement le vide", async () => {
    const json = JSON.parse(await buildExport(moi, "json"));
    expect(json.repas).toHaveLength(7);
    expect(json.pesees).toEqual([expect.objectContaining({ jour: JOUR, poidsKg: 75.1 })]);
    expect(json.alimentsPerso).toHaveLength(1);
    expect(json.favoris).toHaveLength(1);
    expect(await buildExport(moi, "csv")).toContain('"pesee","2026-10-21","75.1 kg"');
    await erasureRepository.deleteAllData(moi);
    const vide = JSON.parse(await buildExport(moi, "json"));
    expect([vide.repas, vide.pesees, vide.alimentsPerso, vide.favoris].every((x) => x.length === 0)).toBe(true);
  });
});
