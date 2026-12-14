import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 3 : repas libre, stock d'aliments, cible du jour.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const ecriture = await import("@/lib/server/services/journal-ecriture.service");
const lecture = await import("@/lib/server/services/journal.service");
const stock = await import("@/lib/server/services/stock.service");
const profils = await import("@/lib/server/services/profil.service");
const { creerCompte } = await import("../helpers/compte-import");

const MAINTENANT = new Date("2026-12-09T10:15:00.000Z");
const JOUR = "2026-12-09";
const id = (n: number) => `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, "0")}`;
const skyr = { id: id(10), nom: "Skyr nature", quantite: "4 pots", categorie: "Produits laitiers", kcal: 60, proteines: 10.3, unite: null };
const oeuf = { id: id(11), nom: "Œuf", quantite: "12", categorie: "Protéines", kcal: 80, proteines: 6.5, unite: "œuf" };
const repasLibre = { id: id(1), jour: JOUR, repas: "midi", nom: "Restaurant fictif", kcal: 900, proteines: 45 };

let moi: string;
let autre: string;
const journee = () => lecture.getJournee(moi, JOUR, MAINTENANT);

beforeAll(async () => {
  moi = await creerCompte(testDb.db as DB, "recette-repas@example.com");
  autre = await creerCompte(testDb.db as DB, "recette-repas-autre@example.com");
});
afterAll(async () => {
  await testDb.close();
});

describe("recette 3 : repas libre", () => {
  it("un repas libre ne porte que kcal et protéines, les totaux du jour suivent", async () => {
    await ecriture.ajouterRepasLibre(moi, repasLibre, MAINTENANT);
    const j = await journee();
    expect(j.total).toMatchObject({ kcal: 900, proteines: 45 });
    expect(j.macrosPartielles).toBe(true);
    expect(j.lignes.find((l) => l.id === repasLibre.id)).toMatchObject({ source: "libre", nom: "Restaurant fictif" });
  });

  it("rejouer la même saisie ne double pas le repas ; la modifier remplace ses valeurs", async () => {
    await ecriture.remplacerRepasLibre(moi, repasLibre, MAINTENANT);
    expect((await journee()).lignes).toHaveLength(1);
    await ecriture.modifierRepasLibre(moi, { ...repasLibre, kcal: 700, proteines: 38 });
    expect((await journee()).total).toMatchObject({ kcal: 700, proteines: 38 });
  });

  it("refuse les kcal absurdes et ne montre pas le repas à un autre compte", async () => {
    await expect(ecriture.ajouterRepasLibre(moi, { ...repasLibre, id: id(2), kcal: 90_000 }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.ajouterRepasLibre(moi, { ...repasLibre, id: id(2), nom: "" }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    expect((await lecture.getJournee(autre, JOUR, MAINTENANT)).lignes).toEqual([]);
    await expect(ecriture.modifierRepasLibre(autre, repasLibre)).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("recette 3 : stock", () => {
  it("ajouter, faire un repas du produit (par 100 g ou par unité), puis défaire le repas", async () => {
    await stock.ajouterProduit(moi, skyr);
    await stock.ajouterProduit(moi, oeuf);
    await stock.produitEnRepas(moi, { id: id(20), produitId: skyr.id, quantite: 250, jour: JOUR, repas: "matin" }, MAINTENANT);
    await stock.produitEnRepas(moi, { id: id(21), produitId: oeuf.id, quantite: 3, jour: JOUR, repas: "matin" }, MAINTENANT);
    const avant = await journee();
    expect(avant.lignes.find((l) => l.id === id(20))).toMatchObject({ nom: "Skyr nature · 250 g", pour100: { kcal: 150, proteines: 25.8 } });
    expect(avant.lignes.find((l) => l.id === id(21))).toMatchObject({ nom: "Œuf · 3 œuf", pour100: { kcal: 240, proteines: 19.5 } });
    await ecriture.supprimerLigne(moi, { id: id(20) });
    const apres = await journee();
    expect(apres.lignes.map((l) => l.id)).not.toContain(id(20));
    expect(apres.total.kcal).toBeCloseTo(avant.total.kcal - 150);
    expect((await stock.listerStockParCategorie(moi)).flatMap((g) => g.produits).map((p) => p.id)).toContain(skyr.id);
  });

  it("retirer un produit puis annuler le retire et le remet sans doublon", async () => {
    const retire = await stock.retirerProduit(moi, { id: oeuf.id });
    expect(await stock.remettreProduit(moi, retire)).toBe(true);
    expect(await stock.remettreProduit(moi, retire)).toBe(false);
    const tous = (await stock.listerStockParCategorie(moi)).flatMap((g) => g.produits);
    expect(tous.filter((p) => p.id === oeuf.id)).toHaveLength(1);
  });

  it("un autre compte ne voit ni ne consomme ce stock", async () => {
    expect(await stock.listerStockParCategorie(autre)).toEqual([]);
    await expect(stock.produitEnRepas(autre, { id: id(22), produitId: skyr.id, quantite: 100, jour: JOUR, repas: "midi" }, MAINTENANT)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("recette 3 : cible du jour", () => {
  const cibles = async () => (await journee()).cibles;

  it("calculée par défaut", async () => {
    expect(await cibles()).toMatchObject({ source: "calculee", bonusKcal: 0 });
  });

  it("kcal et protéines à la main : « manuelle », la cible calculée reste montrée", async () => {
    const calculee = await cibles();
    await profils.reglerCibleManuelle(moi, { kcalManuelle: 2700, proteinesManuellesG: 130, bonusSeanceKcal: null });
    expect(await cibles()).toMatchObject({ source: "manuelle", kcal: 2700, proteinesG: 130, cibleCalculeeKcal: calculee?.kcal });
  });

  it("protéines seules à la main : les kcal restent calculées", async () => {
    await profils.revenirAuCalcul(moi);
    const calculee = await cibles();
    await profils.reglerCibleManuelle(moi, { kcalManuelle: null, proteinesManuellesG: 150, bonusSeanceKcal: null });
    const apres = await cibles();
    expect(apres).toMatchObject({ proteinesG: 150, kcal: calculee?.kcal, bonusKcal: 0 });
    expect(JSON.stringify(apres?.etapes)).toContain("réglées à la main");
  });

  it("revenir au calcul efface les trois réglages", async () => {
    await profils.revenirAuCalcul(moi);
    expect(await profils.getProfil(moi)).toMatchObject({ kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null });
  });

  it("refuse un bonus sans cible et des kcal hors bornes", async () => {
    await expect(profils.reglerCibleManuelle(moi, { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: 300 })).rejects.toMatchObject({ code: "validation_error" });
    await expect(profils.reglerCibleManuelle(moi, { kcalManuelle: 100, proteinesManuellesG: null, bonusSeanceKcal: null })).rejects.toMatchObject({ code: "validation_error" });
  });
});
