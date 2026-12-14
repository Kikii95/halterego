import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Repas libre et stock d'aliments : services sur PGlite.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const ecriture = await import("@/lib/server/services/journal-ecriture.service");
const lecture = await import("@/lib/server/services/journal.service");
const stock = await import("@/lib/server/services/stock.service");

const MAINTENANT = new Date("2026-10-21T10:15:00.000Z");
const JOUR = "2026-10-21";
const id = (n: number) => `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, "0")}`;
const riz = { id: id(1), jour: JOUR, repas: "midi", source: "ciqual", ref: "9104", quantiteG: 200 };
const libre = { id: id(2), jour: JOUR, repas: "midi", nom: "Restaurant", kcal: 800, proteines: 40 };
const skyr = { id: id(10), nom: "Skyr", quantite: "2 pots", categorie: "Produits laitiers", kcal: 60, proteines: 10.3, unite: null };
const oeuf = { id: id(11), nom: "Œuf", quantite: "6", categorie: "Protéines", kcal: 80, proteines: 6.5, unite: "œuf" };

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "repas@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre-repas@example.com", passwordHash: "x" })).id;
});

afterAll(async () => {
  await testDb.close();
});

describe("repas libre", () => {
  it("s'ajoute puis se modifie : les totaux du jour suivent, glucides et lipides sont dits partiels", async () => {
    await ecriture.ajouterLigne(moi, riz, MAINTENANT);
    const sans = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(sans.macrosPartielles).toBe(false);
    await ecriture.ajouterRepasLibre(moi, libre, MAINTENANT);
    const avec = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(avec.total.kcal).toBeCloseTo(sans.total.kcal + 800);
    expect(avec.total.proteines).toBeCloseTo(sans.total.proteines + 40);
    expect(avec.total.glucides).toBeCloseTo(sans.total.glucides);
    expect(avec.macrosPartielles).toBe(true);
    expect(avec.lignes.find((l) => l.id === libre.id)).toMatchObject({ source: "libre", quantiteG: 100, nom: "Restaurant" });

    await ecriture.modifierRepasLibre(moi, { id: libre.id, repas: "collation", nom: "Burger", kcal: 650, proteines: 30 });
    const apres = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(apres.total.kcal).toBeCloseTo(sans.total.kcal + 650);
    expect(apres.lignes.find((l) => l.id === libre.id)).toMatchObject({ nom: "Burger", repas: "collation", quantiteG: 100 });
  });

  it("avec glucides et lipides : lignes et totaux les comptent ; vides à la correction, ils redeviennent des minimums", async () => {
    const complet = { ...libre, id: id(7), glucides: 90, lipides: 25 };
    const avant = await lecture.getJournee(moi, JOUR, MAINTENANT);
    await ecriture.ajouterRepasLibre(moi, complet, MAINTENANT);
    const avec = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(avec.total.glucides).toBeCloseTo(avant.total.glucides + 90);
    expect(avec.total.lipides).toBeCloseTo(avant.total.lipides + 25);
    expect(avec.lignes.find((l) => l.id === complet.id)?.inconnus).toBeUndefined();
    await ecriture.modifierRepasLibre(moi, { id: complet.id, repas: "midi", nom: "Restaurant", kcal: 800, proteines: 40, glucides: 80 });
    const ligne = (await lecture.getJournee(moi, JOUR, MAINTENANT)).lignes.find((l) => l.id === complet.id);
    expect(ligne?.pour100).toMatchObject({ glucides: 80, lipides: 0 });
    expect(ligne?.inconnus).toEqual({ glucides: false, lipides: true });
    await expect(ecriture.ajouterRepasLibre(moi, { ...libre, id: id(8), glucides: -3 }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
  });

  it("n'entre pas dans les récents, qui ne savent pas le relire", async () => {
    const j = await lecture.getJournee(moi, JOUR, MAINTENANT);
    expect(j.recents.map((r) => r.source)).not.toContain("libre");
    expect((await lecture.getResumeDuJour(moi, MAINTENANT)).macrosPartielles).toBe(true);
  });

  it("refuse une saisie invalide, un autre compte et une ligne qui n'est pas un repas libre", async () => {
    await expect(ecriture.ajouterRepasLibre(moi, { ...libre, id: id(3), nom: "  " }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.ajouterRepasLibre(moi, { ...libre, id: id(3), kcal: -1 }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.ajouterRepasLibre(moi, { ...libre, id: id(3), kcal: 90_000 }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.ajouterRepasLibre(moi, { ...libre, id: id(3), jour: "2026-10-22" }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.modifierRepasLibre(autre, { ...libre, id: libre.id })).rejects.toMatchObject({ code: "forbidden" });
    await expect(ecriture.modifierRepasLibre(moi, { ...libre, id: riz.id })).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.modifierRepasLibre(moi, { ...libre, id: id(99) })).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("stock d'aliments", () => {
  it("se liste par catégorie, dans l'ordre de la liste, une catégorie inconnue gardée à la fin", async () => {
    await stock.ajouterProduit(moi, skyr);
    await stock.ajouterProduit(moi, oeuf);
    await stock.remettreProduit(moi, { id: id(12), nom: "Kimchi", quantite: "1 pot", categorie: "Import", kcal: 15, proteines: 1, unite: null });
    const groupes = await stock.listerStockParCategorie(moi);
    expect(groupes.map((g) => g.categorie)).toEqual(["Protéines", "Produits laitiers", "Import"]);
    expect(groupes[0]?.produits.map((p) => p.nom)).toEqual(["Œuf"]);
    expect(await stock.listerStockParCategorie(autre)).toEqual([]);
  });

  it("se modifie, refuse une catégorie inconnue et un produit d'un autre compte", async () => {
    const modifie = await stock.modifierProduit(moi, { ...skyr, quantite: "3 pots", kcal: 62 });
    expect(modifie).toMatchObject({ quantite: "3 pots", kcal: 62 });
    await expect(stock.modifierProduit(moi, { ...skyr, categorie: "Surgelés" })).rejects.toMatchObject({ code: "validation_error" });
    await expect(stock.modifierProduit(autre, skyr)).rejects.toMatchObject({ code: "not_found" });
  });

  it("se retire puis se remet sous le même identifiant, sans doublon si l'annulation est rejouée", async () => {
    const retire = await stock.retirerProduit(moi, { id: skyr.id });
    expect(retire).toMatchObject({ id: skyr.id, nom: "Skyr" });
    await expect(stock.retirerProduit(moi, { id: skyr.id })).rejects.toMatchObject({ code: "not_found" });
    expect((await stock.listerStockParCategorie(moi)).flatMap((g) => g.produits).map((p) => p.id)).not.toContain(skyr.id);
    expect(await stock.remettreProduit(moi, retire)).toBe(true);
    expect(await stock.remettreProduit(moi, retire)).toBe(false);
    const tous = (await stock.listerStockParCategorie(moi)).flatMap((g) => g.produits);
    expect(tous.filter((p) => p.id === skyr.id)).toHaveLength(1);
  });

  it("se transforme en repas libre : par 100 g sans unité, par unité avec une unité", async () => {
    await stock.produitEnRepas(moi, { id: id(20), produitId: skyr.id, quantite: 250, jour: JOUR, repas: "matin" }, MAINTENANT);
    await stock.produitEnRepas(moi, { id: id(21), produitId: oeuf.id, quantite: 3, jour: JOUR, repas: "matin" }, MAINTENANT);
    const lignes = (await lecture.getJournee(moi, JOUR, MAINTENANT)).lignes;
    expect(lignes.find((l) => l.id === id(20))).toMatchObject({ source: "libre", nom: "Skyr · 250 g", pour100: { kcal: 155, proteines: 25.8 } });
    expect(lignes.find((l) => l.id === id(21))).toMatchObject({ nom: "Œuf · 3 œuf", pour100: { kcal: 240, proteines: 19.5 } });
  });

  it("refuse une quantité nulle ou un produit inconnu", async () => {
    await expect(stock.produitEnRepas(moi, { id: id(22), produitId: skyr.id, quantite: 0, jour: JOUR, repas: "midi" }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(stock.produitEnRepas(moi, { id: id(22), produitId: id(98), quantite: 100, jour: JOUR, repas: "midi" }, MAINTENANT)).rejects.toMatchObject({ code: "not_found" });
    await expect(stock.produitEnRepas(autre, { id: id(22), produitId: skyr.id, quantite: 100, jour: JOUR, repas: "midi" }, MAINTENANT)).rejects.toMatchObject({ code: "not_found" });
  });
});
