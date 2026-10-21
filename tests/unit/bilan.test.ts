import { describe, expect, it } from "vitest";
import {
  bilanHebdo,
  calculerCibles,
  decalerJour,
  dernierJourSemaine,
  ecartJours,
  mesurerDepense,
  pente,
  tendance,
  variationTendance,
  type EntreeNutrition,
} from "@/lib/nutrition";
import { SCENARIO_TYPE, simuler } from "../helpers/simulateur";

const PROFIL: EntreeNutrition = {
  sexe: "homme",
  age: 21,
  poidsKg: 75,
  tailleCm: 178,
  masseGrassePct: null,
  activite: "moderee",
  objectif: "masse",
  rythmePctSemaine: null,
};

describe("calendrier", () => {
  it("décale, compte les jours et retrouve le dimanche du bilan", () => {
    expect(decalerJour("2026-10-31", 1)).toBe("2026-11-01");
    expect(ecartJours("2026-10-18", "2026-10-21")).toBe(3);
    expect(dernierJourSemaine("2026-10-21", 0)).toBe("2026-10-18");
    expect(dernierJourSemaine("2026-10-18", 0)).toBe("2026-10-18");
  });
});

describe("tendance", () => {
  it("moyenne mobile α = 0,1, jour sans pesée interpolé", () => {
    const t = tendance([
      { jour: "2026-10-03", kg: 76 },
      { jour: "2026-10-01", kg: 75 },
    ]);
    expect(t.map((p) => p.brutKg)).toEqual([75, null, 76]);
    expect(t[1]?.tendanceKg).toBeCloseTo(75.05, 6);
    expect(t[2]?.tendanceKg).toBeCloseTo(75.145, 6);
  });
  it("variation sur 7 jours, null si l'historique est plus court", () => {
    const pesees = Array.from({ length: 8 }, (_, i) => ({ jour: decalerJour("2026-10-01", i), kg: 75 }));
    expect(variationTendance(tendance(pesees), 7)).toBeCloseTo(0, 9);
    expect(variationTendance(tendance(pesees.slice(0, 5)), 7)).toBeNull();
  });
  it("aucune pesée : pas de tendance", () => {
    expect(tendance([])).toEqual([]);
  });
});

describe("dépense mesurée", () => {
  it("pente des moindres carrés", () => {
    expect(pente([[0, 1], [1, 3], [2, 5]])).toBeCloseTo(2, 9);
    expect(pente([[1, 1], [1, 2]])).toBe(0);
  });
  it("sans bruit, la dépense vraie est retrouvée au kcal près", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 1, apportBruit: 0, eauKg: 0, partPeseesSautees: 0, partJoursOublies: 0, partJoursIncomplets: 0 });
    const m = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports: vie.apports, seuilJourNoteKcal: 1200 });
    expect(m.mesuree).toBe(true);
    if (m.mesuree) expect(Math.abs(m.kcal - SCENARIO_TYPE.depenseVraie)).toBeLessThanOrEqual(15);
  });
  it("critère de la phase : le simulateur retrouve la dépense à ±50 kcal", () => {
    const erreurs: number[] = [];
    for (let g = 1; g <= 60; g += 1) {
      const vie = simuler({ ...SCENARIO_TYPE, graine: g * 7919 });
      const m = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports: vie.apports, seuilJourNoteKcal: 1200 });
      if (m.mesuree) erreurs.push(Math.abs(m.kcal - SCENARIO_TYPE.depenseVraie));
    }
    erreurs.sort((a, b) => a - b);
    const mediane = erreurs[Math.floor(erreurs.length / 2)] ?? Infinity;
    expect(erreurs.length).toBeGreaterThanOrEqual(55);
    expect(mediane).toBeLessThanOrEqual(30);
    expect(erreurs.filter((e) => e <= 50).length / erreurs.length).toBeGreaterThanOrEqual(0.8);
  });
  it("refuse de mesurer avant 14 jours de pesées, et le dit", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 3, jours: 10 });
    const m = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports: vie.apports, seuilJourNoteKcal: 1200 });
    expect(m).toMatchObject({ mesuree: false });
    if (!m.mesuree) expect(m.raison).toMatch(/14 jours/);
  });
  it("refuse de mesurer sans assez de jours notés", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 5, partJoursOublies: 0.7, partJoursIncomplets: 0 });
    const m = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports: vie.apports, seuilJourNoteKcal: 1200 });
    expect(m).toMatchObject({ mesuree: false });
    if (!m.mesuree) expect(m.raison).toMatch(/jours notés/);
  });
  it("un jour sous le seuil compte comme non noté", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 9, partJoursOublies: 0, partJoursIncomplets: 0 });
    const avec = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports: vie.apports, seuilJourNoteKcal: 1200 });
    const apports = new Map(vie.apports);
    apports.set(vie.dernierJour, 300);
    const sans = mesurerDepense({ jusquA: vie.dernierJour, pesees: vie.pesees, apports, seuilJourNoteKcal: 1200 });
    expect(sans.nbJoursNotes).toBe(avec.nbJoursNotes - 1);
  });
});

describe("bilan du dimanche", () => {
  it("la dépense retenue avance par paliers de 200 kcal et converge en 8 semaines", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 42, jours: 63 });
    let precedente = { kcal: 2300, origine: "dépense de départ" };
    let cible = 2600;
    const retenues: number[] = [];
    for (let semaine = 1; semaine <= 8; semaine += 1) {
      const jour = decalerJour(SCENARIO_TYPE.debut, semaine * 7);
      const b = bilanHebdo({ jour, pesees: vie.pesees, apports: vie.apports, profil: PROFIL, precedente, cibleActuelleKcal: cible });
      retenues.push(b.depenseRetenue);
      expect(Math.abs(b.depenseRetenue - precedente.kcal)).toBeLessThanOrEqual(200);
      precedente = { kcal: b.depenseRetenue, origine: "bilan" };
      cible = b.cibles.kcal;
    }
    expect(retenues[0]).toBe(2300);
    expect(Math.abs((retenues.at(-1) ?? 0) - SCENARIO_TYPE.depenseVraie)).toBeLessThanOrEqual(50);
  });
  it("la cible vient de la dépense retenue et de la tendance, expliquée en clair", () => {
    const vie = simuler({ ...SCENARIO_TYPE, graine: 7 });
    const jour = decalerJour(vie.dernierJour, 1);
    const b = bilanHebdo({ jour, pesees: vie.pesees, apports: vie.apports, profil: PROFIL, precedente: { kcal: 2650, origine: "bilan du 21 sept." }, cibleActuelleKcal: 2950 });
    expect(b.mesure.mesuree).toBe(true);
    expect(b.tendanceKg).not.toBeNull();
    expect(b.cibles.depense).toBe(b.depenseRetenue);
    expect(b.cibles.depenseMesuree).toBe(true);
    expect(b.etapesDepense.at(-1)?.nom).toBe("Dépense retenue");
    expect(b.cibles.etapes.map((e) => e.nom)).toContain("Dépense mesurée");
    expect(b.explication[0]).toMatch(/^À la veille du bilan, ta tendance était à \d/);
    expect(b.explication[1]).toMatch(/^Tu dépenses environ/);
    expect(b.explication[2]).toMatch(/cible/);
  });
  it("sans mesure possible, la dépense reste celle d'avant et la raison est donnée", () => {
    const b = bilanHebdo({
      jour: "2026-10-18",
      pesees: [{ jour: "2026-10-15", kg: 75 }],
      apports: new Map(),
      profil: PROFIL,
      precedente: { kcal: 2732, origine: "dépense de départ" },
      cibleActuelleKcal: 3021,
    });
    expect(b.mesure.mesuree).toBe(false);
    expect(b.depenseRetenue).toBe(2732);
    expect(b.explication[1]).toMatch(/^Dépense non mesurée cette semaine : 3 jours de pesées/);
  });
  it("calculerCibles accepte une dépense retenue à la place du facteur d'activité", () => {
    const depart = calculerCibles(PROFIL);
    const c = calculerCibles(PROFIL, { kcal: 2500, etapes: [{ nom: "Dépense retenue", formule: "test", resultat: "2 500 kcal" }] });
    expect(c.kcal).toBe(2500 + depart.ecartJour);
    expect(c.depenseDepart).toBe(depart.depenseDepart);
    expect(c.etapes[0]?.nom).toBe("Dépense retenue");
  });
});
