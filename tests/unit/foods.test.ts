import { describe, expect, it } from "vitest";
import {
  alimentDepuisOff,
  apportsDe,
  arrondi,
  decalerJour,
  minutesLocales,
  mots,
  normaliser,
  parRepas,
  quantiteParDefaut,
  quantitesRapides,
  repasDeLHeure,
  resteDuJour,
  score,
  totalJour,
  type LigneJournal,
} from "@/lib/foods";
import { NB_ALIMENTS_CIQUAL, alimentCiqual, rechercherCiqual } from "@/lib/foods/ciqual";

describe("recherche", () => {
  it("ignore accents, casse, ligatures et ponctuation", () => {
    expect(normaliser("Œuf, entier — cuit dur")).toBe("oeuf entier cuit dur");
    expect(mots("  Pâtes  à la   crème ")).toEqual(["pates", "a", "la", "creme"]);
  });

  it("chaque mot tapé doit commencer un mot du nom ; le premier mot pèse plus", () => {
    const poulet = mots("Poulet, filet, cuit");
    expect(score(poulet, ["pou", "cui"])).toBeCloseTo(3 + 1 - 3 * 0.05);
    expect(score(poulet, ["cuit"])).toBeCloseTo(1 + 1 - 3 * 0.05);
    expect(score(poulet, ["boeuf"])).toBeNull();
    expect(score(poulet, ["ilet"])).toBeCloseTo(0.5 - 3 * 0.05);
  });

  it("trouve les aliments de base dans Ciqual, le plus générique d'abord", () => {
    expect(NB_ALIMENTS_CIQUAL).toBeGreaterThan(3000);
    const riz = rechercherCiqual("riz blanc cuit", 5);
    expect(riz[0]?.nom).toMatch(/^Riz blanc/);
    expect(riz.every((a) => /riz/i.test(a.nom))).toBe(true);
    expect(rechercherCiqual("oeuf", 10).some((a) => /^Oeuf/i.test(a.nom))).toBe(true);
    expect(rechercherCiqual("poulet", 1)[0]?.nom).toMatch(/^Poulet,/);
    expect(rechercherCiqual("banane", 1)[0]?.nom).toMatch(/^Banane,/);
    expect(rechercherCiqual("x")).toEqual(rechercherCiqual("x"));
  });

  it("Ciqual : valeurs pour 100 g du riz blanc cuit (code 9104)", () => {
    expect(alimentCiqual("9104")).toMatchObject({ nom: "Riz blanc, cuit, sans sel ajouté", kcal: 155, proteines: 3.1, glucides: 33.2, lipides: 0.7 });
    expect(alimentCiqual("0")).toBeNull();
  });
});

describe("apports", () => {
  const riz = { kcal: 155, proteines: 3.1, glucides: 33.2, lipides: 0.7 };
  const ligne = (repas: LigneJournal["repas"], quantiteG: number): LigneJournal => ({
    id: `${repas}-${quantiteG}`,
    repas,
    source: "ciqual",
    ref: "9104",
    nom: "riz",
    quantiteG,
    pour100: riz,
  });

  it("règle de trois sur 100 g", () => {
    expect(arrondi(apportsDe(riz, 250))).toEqual({ kcal: 388, proteines: 8, glucides: 83, lipides: 2 });
    expect(apportsDe(riz, 0).kcal).toBe(0);
  });

  it("total du jour et regroupement par repas", () => {
    const lignes = [ligne("midi", 200), ligne("soir", 100), ligne("midi", 50)];
    expect(Math.round(totalJour(lignes).kcal)).toBe(543);
    expect(parRepas(lignes).midi).toHaveLength(2);
    expect(parRepas(lignes).matin).toEqual([]);
  });

  it("le reste du jour montre son calcul, et dit le dépassement", () => {
    const r = resteDuJour(2800, { kcal: 1234.6, proteines: 0, glucides: 0, lipides: 0 }, 3);
    expect(r.kcal).toBe(1565);
    expect(r.etapes.map((e) => e.resultat)).toEqual(["2 800 kcal", "1 235 kcal", "1 565 kcal"]);
    expect(r.etapes[1]?.formule).toContain("3 lignes");
    const trop = resteDuJour(2000, { kcal: 2100, proteines: 0, glucides: 0, lipides: 0 }, 1);
    expect(trop).toMatchObject({ kcal: -100, depasse: true });
    expect(trop.etapes[2]?.nom).toBe("Dépassement");
  });
});

describe("saisie rapide", () => {
  it("quantité proposée : la dernière, sinon la portion, sinon 100 g", () => {
    expect(quantiteParDefaut(30, 45)).toBe(45);
    expect(quantiteParDefaut(30, null)).toBe(30);
    expect(quantiteParDefaut(null, null)).toBe(100);
    expect(quantitesRapides(125)).toEqual([125, 50, 100, 150, 200]);
    expect(quantitesRapides(100)).toEqual([50, 100, 150, 200]);
  });

  it("repas proposé selon l'heure locale", () => {
    expect(repasDeLHeure(7 * 60)).toBe("matin");
    expect(repasDeLHeure(10 * 60 + 30)).toBe("midi");
    expect(repasDeLHeure(16 * 60)).toBe("collation");
    expect(repasDeLHeure(21 * 60)).toBe("soir");
    expect(minutesLocales("Europe/Paris", new Date("2026-10-21T10:15:00Z"))).toBe(12 * 60 + 15);
  });

  it("jours du calendrier, changements de mois compris", () => {
    expect(decalerJour("2026-11-01", -1)).toBe("2026-10-31");
    expect(decalerJour("2026-10-25", 1)).toBe("2026-10-26");
  });
});

describe("Open Food Facts", () => {
  const skyr = {
    code: "3033490004743",
    product_name_fr: "Skyr",
    brands: ["Danone"],
    serving_quantity: "140",
    nutriments: { "energy-kcal_100g": 47.9, proteins_100g: 7.14, carbohydrates_100g: 2.79, fat_100g: 0.143 },
  };

  it("un produit complet devient un aliment", () => {
    expect(alimentDepuisOff(skyr)).toEqual({
      source: "off",
      ref: "3033490004743",
      nom: "Skyr",
      detail: "Danone",
      portionG: 140,
      kcal: 47.9,
      proteines: 7.1,
      glucides: 2.8,
      lipides: 0.1,
    });
  });

  it("énergie en kJ seulement : convertie (÷ 4,184)", () => {
    const n = { ...skyr.nutriments, "energy-kcal_100g": undefined, "energy-kj_100g": 2252 };
    expect(alimentDepuisOff({ ...skyr, nutriments: n })?.kcal).toBe(538);
  });

  it("écarte les produits incomplets ou impossibles", () => {
    expect(alimentDepuisOff({ ...skyr, nutriments: { "energy-kcal_100g": 50 } })).toBeNull();
    expect(alimentDepuisOff({ ...skyr, code: "abc" })).toBeNull();
    expect(alimentDepuisOff({ ...skyr, product_name_fr: " " })).toBeNull();
    expect(alimentDepuisOff({ ...skyr, nutriments: { ...skyr.nutriments, carbohydrates_100g: 140 } })).toBeNull();
    expect(alimentDepuisOff(null)).toBeNull();
  });
});
