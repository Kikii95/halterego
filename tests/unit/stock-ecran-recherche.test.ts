import { describe, expect, it } from "vitest";
import { comptage, filtrerGroupes, nombreDeProduits } from "@/components/stock/stock-ecran";
import type { ProduitStockRecord } from "@/db/schema";
import type { GroupeStock } from "@/lib/server/services/stock.service";

const produit = (nom: string, categorie: string): ProduitStockRecord => ({
  id: crypto.randomUUID(),
  accountId: "00000000-0000-4000-8000-000000000001",
  nom,
  quantite: "1",
  categorie,
  kcal: 100,
  proteines: 10,
  unite: null,
  createdAt: new Date("2026-12-01T10:00:00Z"),
  updatedAt: new Date("2026-12-01T10:00:00Z"),
});

const GROUPES: GroupeStock[] = [
  { categorie: "Protéines", produits: [produit("Œufs", "Protéines"), produit("Blanc de poulet", "Protéines"), produit("Café protéiné", "Protéines")] },
  { categorie: "Féculents", produits: [produit("Riz basmati", "Féculents"), produit("Pâtes", "Féculents")] },
  { categorie: "Épicerie", produits: [produit("Cafés moulus", "Épicerie")] },
];

const noms = (groupes: GroupeStock[]) => groupes.flatMap((g) => g.produits.map((p) => p.nom));

describe("filtrerGroupes", () => {
  it("sans recherche, tout est là, rangé par nom dans chaque catégorie", () => {
    const tout = filtrerGroupes(GROUPES, "");
    expect(tout.map((g) => g.categorie)).toEqual(["Protéines", "Féculents", "Épicerie"]);
    expect(tout[0]?.produits.map((p) => p.nom)).toEqual(["Blanc de poulet", "Café protéiné", "Œufs"]);
  });

  it("ignore les accents et la casse : « oeuf » trouve « Œufs », « CAFE » trouve les cafés", () => {
    expect(noms(filtrerGroupes(GROUPES, "oeuf"))).toEqual(["Œufs"]);
    expect(noms(filtrerGroupes(GROUPES, "CAFE"))).toEqual(["Café protéiné", "Cafés moulus"]);
    expect(noms(filtrerGroupes(GROUPES, "pates"))).toEqual(["Pâtes"]);
  });

  it("chaque mot tapé doit se trouver dans le nom, dans n'importe quel ordre", () => {
    expect(noms(filtrerGroupes(GROUPES, "poulet blanc"))).toEqual(["Blanc de poulet"]);
    expect(noms(filtrerGroupes(GROUPES, "cafe moulus"))).toEqual(["Cafés moulus"]);
  });

  it("une catégorie sans produit trouvé disparaît, une recherche sans résultat rend une liste vide", () => {
    expect(filtrerGroupes(GROUPES, "riz").map((g) => g.categorie)).toEqual(["Féculents"]);
    expect(filtrerGroupes(GROUPES, "saumon")).toEqual([]);
  });

  it("ne modifie pas la liste reçue", () => {
    const avant = noms(GROUPES);
    filtrerGroupes(GROUPES, "oeuf");
    expect(noms(GROUPES)).toEqual(avant);
  });
});

describe("comptage", () => {
  it("dit le nombre de produits au singulier, au pluriel, ou le stock vide", () => {
    expect(comptage(0)).toBe("Stock vide");
    expect(comptage(1)).toBe("1 produit");
    expect(comptage(6)).toBe("6 produits");
    expect(nombreDeProduits(GROUPES)).toBe(6);
    expect(nombreDeProduits([])).toBe(0);
  });
});
