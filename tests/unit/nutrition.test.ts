import { describe, expect, it } from "vitest";
import {
  ageAu,
  calculerCibles,
  cunningham,
  ecartJournalier,
  katchMcArdle,
  masseMaigreKg,
  mifflin,
  repartirMacros,
  rythmeRetenu,
  type EntreeNutrition,
} from "@/lib/nutrition";

// Vecteurs calculés à la main depuis les formules publiées (sources dans lib/nutrition/*).

const BASE: EntreeNutrition = {
  sexe: "homme",
  age: 21,
  poidsKg: 75,
  tailleCm: 178,
  masseGrassePct: null,
  activite: "moderee",
  objectif: "masse",
  rythmePctSemaine: null,
};

describe("métabolisme de base", () => {
  it("Mifflin homme : 10×75 + 6,25×178 − 5×21 + 5 = 1 762,5", () => {
    expect(mifflin(BASE)).toBeCloseTo(1762.5, 6);
  });
  it("Mifflin femme : 10×60 + 6,25×165 − 5×30 − 161 = 1 320,25", () => {
    expect(mifflin({ sexe: "femme", poidsKg: 60, tailleCm: 165, age: 30 })).toBeCloseTo(1320.25, 6);
  });
  it("masse maigre : 75 kg à 15 % = 63,75 kg", () => {
    expect(masseMaigreKg(75, 15)).toBeCloseTo(63.75, 6);
  });
  it("Cunningham : 500 + 22 × 63,75 = 1 902,5", () => {
    expect(cunningham(63.75)).toBeCloseTo(1902.5, 6);
  });
  it("Katch-McArdle : 370 + 21,6 × 63,75 = 1 747", () => {
    expect(katchMcArdle(63.75)).toBeCloseTo(1747, 6);
  });
});

describe("rythme et écart", () => {
  it("défauts : sèche −0,75 %, masse +0,35 %, maintien 0", () => {
    expect(rythmeRetenu("seche", null)).toEqual({ pct: -0.75, borne: false });
    expect(rythmeRetenu("masse", null)).toEqual({ pct: 0.35, borne: false });
    expect(rythmeRetenu("maintien", null)).toEqual({ pct: 0, borne: false });
  });
  it("plafonds : perte à −1 %, prise à +0,5 %, sens forcé par l'objectif", () => {
    expect(rythmeRetenu("seche", -2)).toEqual({ pct: -1, borne: true });
    expect(rythmeRetenu("masse", 1)).toEqual({ pct: 0.5, borne: true });
    expect(rythmeRetenu("seche", 0.5)).toEqual({ pct: 0, borne: true });
  });
  it("écart : +0,35 % × 75 kg × 7 700 ÷ 7 = +288,75 kcal/j", () => {
    expect(ecartJournalier(0.35, 75)).toBeCloseTo(288.75, 6);
  });
});

describe("macros", () => {
  it("3 000 kcal, 75 kg, masse : 135 g P, 83 g L, 428 g G", () => {
    const m = repartirMacros(3000, 75, "masse");
    expect(m.proteinesG).toBe(135);
    expect(m.lipidesG).toBe(83);
    expect(m.glucidesG).toBe(428);
  });
  it("le plancher lipidique de 0,6 g/kg s'applique aux cibles basses", () => {
    expect(repartirMacros(1500, 100, "seche").lipidesG).toBe(60);
  });
  it("glucides jamais négatifs", () => {
    expect(repartirMacros(1000, 120, "seche").glucidesG).toBe(0);
  });
});

describe("calculerCibles", () => {
  it("homme 21 ans, 75 kg, 178 cm, modérée, masse : 1 763 → 2 732 → 3 021 kcal", () => {
    const c = calculerCibles(BASE);
    expect(c.metabolismeBase).toBe(1763);
    expect(c.depenseDepart).toBe(2732);
    expect(c.ecartJour).toBe(289);
    expect(c.kcal).toBe(3021);
    expect(c.formuleMetabolisme).toBe("mifflin");
    expect(c.alertes).toEqual([]);
    expect(c.etapes.map((e) => e.nom)).toEqual([
      "Métabolisme de base (Mifflin-St Jeor)",
      "Dépense de départ",
      "Écart pour l'objectif",
      "Cible du jour",
      "Protéines",
      "Lipides",
      "Glucides",
    ]);
  });
  it("masse grasse connue : Cunningham", () => {
    const c = calculerCibles({ ...BASE, masseGrassePct: 15 });
    expect(c.formuleMetabolisme).toBe("cunningham");
    expect(c.metabolismeBase).toBe(1903);
  });
  it("les kcal annoncées couvrent les macros à 10 kcal près quand il reste des glucides", () => {
    const c = calculerCibles(BASE);
    const total = c.proteinesG * 4 + c.lipidesG * 9 + c.glucidesG * 4;
    expect(Math.abs(total - c.kcal)).toBeLessThanOrEqual(10);
  });
  it("alerte si la cible passe sous le métabolisme de base", () => {
    const c = calculerCibles({ ...BASE, activite: "sedentaire", objectif: "seche", rythmePctSemaine: -1 });
    expect(c.kcal).toBeLessThan(c.metabolismeBase);
    expect(c.alertes.some((a) => a.includes("métabolisme de base"))).toBe(true);
  });
  it("formule affichée avec les valeurs substituées", () => {
    expect(calculerCibles(BASE).etapes[0]?.formule).toBe("10 × 75 + 6,25 × 178 − 5 × 21 + 5");
  });
});

describe("ageAu", () => {
  it("compte les années révolues", () => {
    expect(ageAu("2005-03-12", "2026-10-20")).toBe(21);
    expect(ageAu("2005-10-21", "2026-10-20")).toBe(20);
    expect(ageAu("2005-10-20", "2026-10-20")).toBe(21);
  });
});
