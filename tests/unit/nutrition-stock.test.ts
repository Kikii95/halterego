import { describe, expect, it } from "vitest";
import { ligneDepuisStock, type ProduitStock } from "@/lib/nutrition";

const RIZ: ProduitStock = { nom: "Riz", kcal: 350, proteines: 7.5, unite: null };
const OEUF: ProduitStock = { nom: "Œuf", kcal: 70, proteines: 6.3, unite: "œuf" };

describe("ligneDepuisStock", () => {
  it("pour 100 g : 250 g de riz = 875 kcal et 18,8 g de protéines", () => {
    expect(ligneDepuisStock(RIZ, 250)).toEqual({ nom: "Riz · 250 g", kcal: 875, proteinesG: 18.8, glucidesG: null, lipidesG: null });
  });

  it("par unité : 3 œufs = 210 kcal, virgule décimale dans le nom", () => {
    expect(ligneDepuisStock(OEUF, 3)).toMatchObject({ nom: "Œuf · 3 œuf", kcal: 210, proteinesG: 18.9 });
    expect(ligneDepuisStock(OEUF, 1.5)?.nom).toBe("Œuf · 1,5 œuf");
  });

  it("produit sans glucides ni lipides : la ligne les garde à null, jamais 0", () => {
    const ligne = ligneDepuisStock(RIZ, 100);
    expect(ligne?.glucidesG).toBeNull();
    expect(ligne?.lipidesG).toBeNull();
  });

  it("quantité nulle, négative ou non finie : pas de ligne", () => {
    for (const q of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) expect(ligneDepuisStock(RIZ, q)).toBeNull();
  });
});
