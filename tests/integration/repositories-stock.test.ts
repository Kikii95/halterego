import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { NewProduitStock } from "@/db/schema";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { propositionRepository } from "@/lib/server/repositories/proposition.repo";
import { stockRepository } from "@/lib/server/repositories/stock.repo";
import { makeTestDb, type TestDb } from "../helpers/test-db";

let ctx: TestDb;
let moi: string;
let autre: string;

const id = (n: number) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, "0")}`;
const produit = (accountId: string, n: number, nom: string, categorie = "Divers"): NewProduitStock => ({
  id: id(n),
  accountId,
  nom,
  quantite: "500 g",
  categorie,
  kcal: 120,
  proteines: 8,
});

beforeAll(async () => {
  ctx = await makeTestDb();
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" }, ctx.db)).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" }, ctx.db)).id;
});

afterAll(async () => {
  await ctx.close();
});

describe("stockRepository", () => {
  it("ajouterProduits crée, rejoue sans doublon et rend le nombre créé", async () => {
    const lot = [produit(moi, 1, "Riz"), produit(moi, 2, "Skyr", "Laitiers")];
    expect(await stockRepository.ajouterProduits(lot, ctx.db)).toBe(2);
    expect(await stockRepository.ajouterProduits([...lot, produit(moi, 3, "Avoine")], ctx.db)).toBe(1);
    expect(await stockRepository.ajouterProduits([], ctx.db)).toBe(0);
    expect(await stockRepository.listerStock(moi, ctx.db)).toHaveLength(3);
  });

  it("liste par catégorie puis par nom", async () => {
    const noms = (await stockRepository.listerStock(moi, ctx.db)).map((p) => p.nom);
    expect(noms).toEqual(["Avoine", "Riz", "Skyr"]);
  });

  it("garde l'unité nulle ou posée telle quelle", async () => {
    await stockRepository.ajouterProduits([{ ...produit(moi, 4, "Oeuf"), unite: "pièce" }], ctx.db);
    expect((await stockRepository.findProduit(moi, id(4), ctx.db))?.unite).toBe("pièce");
    expect((await stockRepository.findProduit(moi, id(1), ctx.db))?.unite).toBeNull();
  });

  it("modifierProduit change les champs et rend la ligne ; null si absente", async () => {
    const champs = { nom: "Riz basmati", quantite: "1 kg", categorie: "Féculents", kcal: 130, proteines: 3, unite: null };
    const row = await stockRepository.modifierProduit(moi, id(1), champs, ctx.db);
    expect(row).toMatchObject({ nom: "Riz basmati", quantite: "1 kg", kcal: 130 });
    expect(await stockRepository.modifierProduit(moi, id(99), champs, ctx.db)).toBeNull();
  });

  it("n'accède jamais au produit d'un autre compte (lecture, modification, retrait)", async () => {
    const champs = { nom: "Piraté", quantite: "0", categorie: "Épicerie", kcal: 0, proteines: 0, unite: null };
    expect(await stockRepository.findProduit(autre, id(1), ctx.db)).toBeNull();
    expect(await stockRepository.modifierProduit(autre, id(1), champs, ctx.db)).toBeNull();
    expect(await stockRepository.retirerProduit(autre, id(1), ctx.db)).toBeNull();
    expect((await stockRepository.findProduit(moi, id(1), ctx.db))?.nom).toBe("Riz basmati");
    expect(await stockRepository.listerStock(autre, ctx.db)).toEqual([]);
  });

  it("retirerProduit rend la ligne, que ajouterProduits réécrit à l'identique (Annuler)", async () => {
    const retire = await stockRepository.retirerProduit(moi, id(2), ctx.db);
    expect(retire?.nom).toBe("Skyr");
    expect(await stockRepository.findProduit(moi, id(2), ctx.db)).toBeNull();
    expect(await stockRepository.ajouterProduits(retire ? [retire] : [], ctx.db)).toBe(1);
    expect(await stockRepository.findProduit(moi, id(2), ctx.db)).toEqual(retire);
    expect(await stockRepository.retirerProduit(moi, id(98), ctx.db)).toBeNull();
  });
});

describe("propositionRepository", () => {
  const fiche = (accountId: string, ficheId: string, titre: string, creeA: string) => ({
    accountId,
    id: ficheId,
    titre,
    contenu: { titre, blocs: [{ n: 1 }] },
    creeA: new Date(creeA),
  });

  it("ajouterPropositions crée, rejoue sans doublon et ne réécrit pas", async () => {
    const lot = [fiche(moi, "s1", "Haut du corps", "2026-11-01T10:00:00Z"), fiche(moi, "s2", "Jambes", "2026-11-05T10:00:00Z")];
    expect(await propositionRepository.ajouterPropositions(lot, ctx.db)).toBe(2);
    expect(await propositionRepository.ajouterPropositions([fiche(moi, "s1", "Écrasé", "2026-12-01T10:00:00Z")], ctx.db)).toBe(0);
    expect(await propositionRepository.ajouterPropositions([], ctx.db)).toBe(0);
    expect((await propositionRepository.findProposition(moi, "s1", ctx.db))?.titre).toBe("Haut du corps");
  });

  it("liste la plus récente d'abord et relit le document jsonb", async () => {
    const liste = await propositionRepository.listerPropositions(moi, ctx.db);
    expect(liste.map((f) => f.id)).toEqual(["s2", "s1"]);
    expect(liste[1]?.contenu).toEqual({ titre: "Haut du corps", blocs: [{ n: 1 }] });
  });

  it("isole les comptes : même identifiant chez un autre, aucune fuite", async () => {
    expect(await propositionRepository.ajouterPropositions([fiche(autre, "s1", "À l'autre", "2026-11-02T10:00:00Z")], ctx.db)).toBe(1);
    expect((await propositionRepository.findProposition(moi, "s1", ctx.db))?.titre).toBe("Haut du corps");
    expect((await propositionRepository.listerPropositions(autre, ctx.db)).map((f) => f.titre)).toEqual(["À l'autre"]);
    expect(await propositionRepository.findProposition(moi, "absente", ctx.db)).toBeNull();
  });
});
