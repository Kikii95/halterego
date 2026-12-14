import { describe, expect, it } from "vitest";
import {
  BROUILLON_PRODUIT_VIDE,
  apercuRepas,
  baseDuProduit,
  brouillonDepuisProduit,
  lectureApercu,
  libelleEnergie,
  libelleProteines,
  quantiteProposee,
  uniteDeQuantite,
  valeursProduit,
  verifierProduit,
  type BrouillonProduit,
} from "@/components/stock/stock-ecran";
import type { ProduitStockRecord } from "@/db/schema";

const RIZ: BrouillonProduit = { nom: "Riz basmati", quantite: "1 kg", kcal: "350", proteines: "7,5", unite: "", categorie: "Féculents" };

const ENREGISTRE: ProduitStockRecord = {
  id: "00000000-0000-4000-8000-000000000002",
  accountId: "00000000-0000-4000-8000-000000000001",
  nom: "Œufs",
  quantite: "6 œufs",
  categorie: "Protéines",
  kcal: 70,
  proteines: 6.3,
  unite: "œuf",
  createdAt: new Date("2026-12-01T10:00:00Z"),
  updatedAt: new Date("2026-12-01T10:00:00Z"),
};

describe("verifierProduit", () => {
  it("lit la virgule et rend la saisie, sans unité = null", () => {
    expect(verifierProduit(RIZ)).toEqual({
      ok: true,
      saisie: { nom: "Riz basmati", quantite: "1 kg", categorie: "Féculents", kcal: 350, proteines: 7.5, unite: null },
    });
  });

  it("garde l'unité nommée, rognée", () => {
    const v = verifierProduit({ ...RIZ, unite: " œuf " });
    expect(v.ok && v.saisie.unite).toBe("œuf");
  });

  it("dit ce qui manque : kcal, protéines, nom, quantité", () => {
    expect(verifierProduit({ ...RIZ, kcal: "" })).toEqual({ ok: false, erreur: "Indique les kcal du produit (0 s'il n'en a pas)" });
    expect(verifierProduit({ ...RIZ, proteines: "abc" })).toEqual({ ok: false, erreur: "Indique les protéines du produit (0 s'il n'y en a pas)" });
    expect(verifierProduit({ ...RIZ, nom: "  " })).toEqual({ ok: false, erreur: "Donne un nom au produit" });
    expect(verifierProduit({ ...RIZ, quantite: "" })).toEqual({ ok: false, erreur: "Note une quantité" });
  });

  it("refuse une valeur négative ou hors borne", () => {
    expect(verifierProduit({ ...RIZ, kcal: "-1" }).ok).toBe(false);
    expect(verifierProduit({ ...RIZ, proteines: "501" }).ok).toBe(false);
  });

  it("le brouillon vide propose la catégorie par défaut et ne passe pas", () => {
    expect(BROUILLON_PRODUIT_VIDE.categorie).toBe("Épicerie");
    expect(verifierProduit(BROUILLON_PRODUIT_VIDE).ok).toBe(false);
  });
});

describe("brouillonDepuisProduit", () => {
  it("remet le produit en texte éditable", () => {
    expect(brouillonDepuisProduit(ENREGISTRE)).toEqual({ nom: "Œufs", quantite: "6 œufs", kcal: "70", proteines: "6.3", unite: "œuf", categorie: "Protéines" });
  });

  it("une catégorie d'import hors liste passe à la catégorie par défaut, sans casser la saisie", () => {
    const b = brouillonDepuisProduit({ ...ENREGISTRE, categorie: "Surgelés", unite: null });
    expect(b.categorie).toBe("Épicerie");
    expect(b.unite).toBe("");
    expect(verifierProduit(b).ok).toBe(true);
  });
});

describe("lectures", () => {
  it("la base des valeurs : 100 g sans unité, l'unité sinon", () => {
    expect(baseDuProduit(null)).toBe("100 g");
    expect(baseDuProduit("  ")).toBe("100 g");
    expect(baseDuProduit("œuf")).toBe("œuf");
    expect(libelleEnergie("")).toBe("kcal pour 100 g");
    expect(libelleEnergie("pot")).toBe("kcal par pot");
    expect(libelleProteines("")).toBe("Protéines pour 100 g");
    expect(libelleProteines(" pot ")).toBe("Protéines par pot");
  });

  it("les valeurs d'une ligne, en français", () => {
    expect(valeursProduit(ENREGISTRE)).toBe("70 kcal · 6,3 g de protéines / œuf");
    expect(valeursProduit({ kcal: 1250.4, proteines: 7.5, unite: null })).toBe("1 250 kcal · 7,5 g de protéines / 100 g");
  });

  it("la quantité proposée : 100 pour des grammes, 1 pour une unité", () => {
    expect(quantiteProposee(null)).toBe("100");
    expect(quantiteProposee("œuf")).toBe("1");
    expect(uniteDeQuantite(null)).toBe("g");
    expect(uniteDeQuantite("œuf")).toBe("œuf");
  });
});

describe("apercuRepas", () => {
  it("calcule comme à l'écriture : 3 œufs = 210 kcal", () => {
    const ligne = apercuRepas(ENREGISTRE, "3");
    expect(ligne).toMatchObject({ nom: "Œufs · 3 œuf", kcal: 210, proteinesG: 18.9 });
    expect(ligne && lectureApercu(ligne)).toBe("210 kcal · 18,9 g de protéines");
  });

  it("virgule acceptée, grammes pour un produit sans unité", () => {
    expect(apercuRepas({ ...ENREGISTRE, unite: null, kcal: 350, proteines: 7.5 }, "250,5")?.kcal).toBe(877);
  });

  it("vide, illisible, nul ou négatif : pas d'aperçu", () => {
    for (const texte of ["", "abc", "0", "-2"]) expect(apercuRepas(ENREGISTRE, texte)).toBeNull();
  });
});
