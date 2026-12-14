import { describe, expect, it } from "vitest";
import { CIBLE_MANUELLE } from "@/core/constants";
import { calculerCibles, cibleDuJour, type EntreeNutrition, type ReglageCible } from "@/lib/nutrition";

const ENTREE: EntreeNutrition = {
  sexe: "homme",
  age: 21,
  poidsKg: 75,
  tailleCm: 178,
  masseGrassePct: null,
  activite: "moderee",
  objectif: "masse",
  rythmePctSemaine: null,
};
const CALCULEE = calculerCibles(ENTREE);
const VIDE: ReglageCible = { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null };

describe("cibleDuJour", () => {
  it("trois réglages à null : la cible calculée est rendue à l'identique, jour de séance ou non", () => {
    for (const seance of [true, false]) {
      const c = cibleDuJour(CALCULEE, VIDE, seance, ENTREE);
      expect(c).toEqual({ ...CALCULEE, source: "calculee", bonusKcal: 0, cibleCalculeeKcal: CALCULEE.kcal });
    }
  });

  it("mode calculé : un bonus réglé est ignoré", () => {
    const c = cibleDuJour(CALCULEE, { ...VIDE, bonusSeanceKcal: 300 }, true, ENTREE);
    expect(c.kcal).toBe(CALCULEE.kcal);
    expect(c.bonusKcal).toBe(0);
    expect(c.source).toBe("calculee");
  });

  it("mode manuel : le bonus s'ajoute un jour de séance, pas un jour sans séance", () => {
    const reglage = { kcalManuelle: 2800, proteinesManuellesG: null, bonusSeanceKcal: 200 };
    const seance = cibleDuJour(CALCULEE, reglage, true, ENTREE);
    const repos = cibleDuJour(CALCULEE, reglage, false, ENTREE);
    expect(seance.kcal).toBe(3000);
    expect(seance.bonusKcal).toBe(200);
    expect(seance.source).toBe("manuelle");
    expect(repos.kcal).toBe(2800);
    expect(repos.bonusKcal).toBe(0);
    expect(seance.cibleCalculeeKcal).toBe(CALCULEE.kcal);
  });

  it("mode manuel : protéines réglées, lipides recalculés, glucides = reste", () => {
    const c = cibleDuJour(CALCULEE, { kcalManuelle: 3000, proteinesManuellesG: 150, bonusSeanceKcal: null }, true, ENTREE);
    expect(c.proteinesG).toBe(150);
    expect(c.lipidesG).toBe(Math.round((0.25 * 3000) / 9));
    expect(c.glucidesG).toBe(Math.round((3000 - 150 * 4 - c.lipidesG * 9) / 4));
    expect(c.etapes.map((e) => e.nom)).toContain("Base réglée à la main");
  });

  it("quatre combinaisons : la base ne se dit « réglée à la main » que si les kcal le sont", () => {
    const noms = (r: ReglageCible) => cibleDuJour(CALCULEE, r, false, ENTREE).etapes.map((e) => e.nom);
    const etapesCalculees = CALCULEE.etapes.slice(0, CALCULEE.etapes.findIndex((e) => e.nom === "Cible du jour") + 1);

    expect(cibleDuJour(CALCULEE, VIDE, false, ENTREE).etapes).toEqual(CALCULEE.etapes);

    const kcalSeules = noms({ ...VIDE, kcalManuelle: 2800 });
    expect(kcalSeules).toContain("Base réglée à la main");
    expect(kcalSeules).not.toContain("Dépense de départ");

    const proteinesSeules = cibleDuJour(CALCULEE, { ...VIDE, proteinesManuellesG: 150 }, false, ENTREE);
    expect(proteinesSeules.kcal).toBe(CALCULEE.kcal);
    expect(proteinesSeules.proteinesG).toBe(150);
    expect(proteinesSeules.etapes.map((e) => e.nom)).not.toContain("Base réglée à la main");
    expect(proteinesSeules.etapes.slice(0, etapesCalculees.length)).toEqual(etapesCalculees);
    expect(proteinesSeules.etapes.find((e) => e.nom === "Protéines")?.formule).toBe("réglées à la main");

    const deux = noms({ kcalManuelle: 2800, proteinesManuellesG: 150, bonusSeanceKcal: null });
    expect(deux).toContain("Base réglée à la main");
    expect(deux).not.toContain("Dépense de départ");
  });

  it("hors bornes : ramené à la borne avec une alerte (ADR-0005 § Plan des constantes, « bornes de saisie »)", () => {
    const haut = cibleDuJour(CALCULEE, { kcalManuelle: 20000, proteinesManuellesG: 10, bonusSeanceKcal: 5000 }, true, ENTREE);
    expect(haut.proteinesG).toBe(CIBLE_MANUELLE.PROTEINES_MIN_G);
    expect(haut.bonusKcal).toBe(CIBLE_MANUELLE.BONUS_MAX_KCAL);
    expect(haut.kcal).toBe(CIBLE_MANUELLE.KCAL_MAX + CIBLE_MANUELLE.BONUS_MAX_KCAL);
    expect(haut.alertes.length).toBeGreaterThanOrEqual(3);
    const bas = cibleDuJour(CALCULEE, { kcalManuelle: 100, proteinesManuellesG: null, bonusSeanceKcal: null }, false, ENTREE);
    expect(bas.kcal).toBe(CIBLE_MANUELLE.KCAL_MIN);
  });
});
