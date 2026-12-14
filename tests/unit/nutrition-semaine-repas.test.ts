import { describe, expect, it } from "vitest";
import { suiviMois, suiviSeptJours, type LigneSuivi } from "@/lib/nutrition";

// « Aujourd'hui » = jeudi 10 décembre 2026 : les sept jours vont du 4 au 10.
const AUJOURDHUI = "2026-12-10";
// Valeurs pour 100 g, comme en base.
const ligne = (jour: string, quantiteG: number, kcal: number, proteines: number, glucides: number | null = 10, lipides: number | null = 5): LigneSuivi => ({
  jour,
  quantiteG,
  kcal,
  proteines,
  glucides,
  lipides,
});
// Une ligne libre vaut 100 g d'elle-même, glucides et lipides inconnus.
const libre = (jour: string, kcal: number, proteines: number): LigneSuivi => ligne(jour, 100, kcal, proteines, null, null);

describe("sept derniers jours", () => {
  it("sans aucune saisie : sept jours non saisis, moyennes nulles (pas zéro)", () => {
    const suivi = suiviSeptJours([], AUJOURDHUI);
    expect(suivi.jours.map((j) => j.jour)).toEqual(["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"]);
    expect(suivi.jours.every((j) => !j.saisi && j.kcal === null && j.proteinesG === null && j.lignes === 0)).toBe(true);
    expect(suivi.moyenne).toEqual({ kcal: null, proteinesG: null, joursSaisis: 0, joursTotal: 7, joursPartiels: 0 });
  });

  it("totalise kcal et protéines par jour depuis les valeurs pour 100 g", () => {
    const lignes = [ligne("2026-12-10", 200, 150, 20), ligne("2026-12-10", 50, 400, 10)];
    const jour = suiviSeptJours(lignes, AUJOURDHUI).jours[6];
    expect(jour).toMatchObject({ saisi: true, lignes: 2, macrosPartielles: false });
    expect(jour?.kcal).toBeCloseTo(200 * 1.5 + 50 * 4, 6);
    expect(jour?.proteinesG).toBeCloseTo(40 + 5, 6);
  });

  it("un jour sans saisie n'entre pas dans la moyenne : 2000 et 3000 kcal sur deux jours donnent 2500, pas 1000", () => {
    const lignes = [ligne("2026-12-05", 100, 2000, 100), ligne("2026-12-09", 100, 3000, 150)];
    const { moyenne, jours } = suiviSeptJours(lignes, AUJOURDHUI);
    expect(moyenne).toMatchObject({ kcal: 2500, proteinesG: 125, joursSaisis: 2, joursTotal: 7 });
    expect(jours[1]?.kcal).toBe(2000);
    expect(jours[0]?.kcal).toBeNull();
  });

  it("un jour saisi à zéro kcal est un jour saisi : il baisse la moyenne", () => {
    const lignes = [ligne("2026-12-09", 100, 0, 0), ligne("2026-12-10", 100, 2000, 100)];
    const { moyenne, jours } = suiviSeptJours(lignes, AUJOURDHUI);
    expect(jours[5]).toMatchObject({ saisi: true, kcal: 0 });
    expect(moyenne).toMatchObject({ kcal: 1000, joursSaisis: 2 });
  });

  it("une ligne libre à macros inconnues garde kcal et protéines exacts et rend les macros du jour partielles", () => {
    const lignes = [ligne("2026-12-08", 100, 500, 30), libre("2026-12-08", 300, 12), ligne("2026-12-09", 100, 600, 40)];
    const suivi = suiviSeptJours(lignes, AUJOURDHUI);
    expect(suivi.jours[4]).toMatchObject({ kcal: 800, proteinesG: 42, macrosPartielles: true });
    expect(suivi.jours[5]?.macrosPartielles).toBe(false);
    expect(suivi.moyenne.joursPartiels).toBe(1);
  });

  it("ignore les lignes hors des sept jours", () => {
    const lignes = [ligne("2026-12-03", 100, 9999, 999), ligne("2026-12-11", 100, 9999, 999)];
    expect(suiviSeptJours(lignes, AUJOURDHUI).moyenne.joursSaisis).toBe(0);
  });

  it("à cheval sur deux mois : les sept jours passent du 29 novembre au 5 décembre", () => {
    expect(suiviSeptJours([], "2026-12-05").jours.map((j) => j.jour)).toEqual([
      "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05",
    ]);
  });
});

describe("mois de repas", () => {
  it("un mois fini compte tous ses jours (février 2027 : 28)", () => {
    const suivi = suiviMois([ligne("2027-02-14", 100, 2200, 120)], "2027-02", "2027-03-15");
    expect(suivi.jours).toHaveLength(28);
    expect(suivi.jours[0]?.jour).toBe("2027-02-01");
    expect(suivi.jours[27]?.jour).toBe("2027-02-28");
    expect(suivi.moyenne).toMatchObject({ kcal: 2200, joursSaisis: 1, joursTotal: 28 });
  });

  it("février d'une année bissextile : 29 jours", () => {
    expect(suiviMois([], "2028-02", "2028-03-01").jours).toHaveLength(29);
  });

  it("le mois en cours s'arrête à aujourd'hui : un jour à venir n'est pas un jour sans saisie", () => {
    const suivi = suiviMois([ligne("2026-12-02", 100, 1800, 90)], "2026-12", AUJOURDHUI);
    expect(suivi.jours).toHaveLength(10);
    expect(suivi.jours[9]?.jour).toBe(AUJOURDHUI);
    expect(suivi.moyenne).toMatchObject({ joursSaisis: 1, joursTotal: 10 });
  });

  it("ignore les lignes des autres mois et garde les partielles distinctes", () => {
    const lignes = [ligne("2026-11-30", 100, 9999, 999), libre("2026-12-01", 700, 25), ligne("2026-12-02", 100, 2000, 100)];
    const suivi = suiviMois(lignes, "2026-12", AUJOURDHUI);
    expect(suivi.moyenne).toMatchObject({ kcal: 1350, joursSaisis: 2, joursPartiels: 1 });
  });

  it("un mois à venir n'a aucun jour", () => {
    expect(suiviMois([], "2027-01", AUJOURDHUI)).toEqual({
      jours: [],
      moyenne: { kcal: null, proteinesG: null, joursSaisis: 0, joursTotal: 0, joursPartiels: 0 },
    });
  });
});
