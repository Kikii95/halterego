import { describe, expect, it } from "vitest";
import { estManuelle, etapesAvecCalculee, lectureCalculee, mentionCible } from "@/components/profil/mention-cible";
import { apercuReglage, brouillonDepuisReglage, estReglee, verifierCible, verifierTourBras } from "@/components/profil/reglage";
import { CIBLE_MANUELLE, PROFIL } from "@/core/constants";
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
const AUCUN: ReglageCible = { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null };
const MAIN: ReglageCible = { kcalManuelle: 2600, proteinesManuellesG: 160, bonusSeanceKcal: 300 };

describe("verifierCible", () => {
  it("lit des entiers tapés avec virgule ou espaces", () => {
    const v = verifierCible({ kcal: "2 600", proteines: "160", bonus: "300" });
    expect(v).toEqual({ ok: true, saisie: MAIN });
  });
  it("garde null pour un champ vide", () => {
    const v = verifierCible({ kcal: "2600", proteines: "", bonus: "" });
    expect(v).toEqual({ ok: true, saisie: { kcalManuelle: 2600, proteinesManuellesG: null, bonusSeanceKcal: null } });
  });
  it("accepte des protéines seules", () => {
    expect(verifierCible({ kcal: "", proteines: "150", bonus: "" }).ok).toBe(true);
  });
  it("refuse de ne rien régler : c'est « revenir au calcul »", () => {
    expect(verifierCible({ kcal: " ", proteines: "", bonus: "200" })).toEqual({ ok: false, erreur: "Règle la cible ou les protéines, ou reviens au calcul" });
  });
  it("refuse un bonus sans cible à la main", () => {
    const v = verifierCible({ kcal: "", proteines: "150", bonus: "200" });
    expect(v).toEqual({ ok: false, erreur: "Le bonus s'ajoute à une cible réglée à la main : règle d'abord la cible" });
  });
  it("refuse hors bornes avec le message du serveur", () => {
    expect(verifierCible({ kcal: String(CIBLE_MANUELLE.KCAL_MIN - 1), proteines: "", bonus: "" })).toEqual({
      ok: false,
      erreur: `Cible : ${CIBLE_MANUELLE.KCAL_MIN} minimum`,
    });
    expect(verifierCible({ kcal: "2600", proteines: "", bonus: String(CIBLE_MANUELLE.BONUS_MAX_KCAL + 1) })).toMatchObject({ ok: false });
  });
  it("refuse un texte illisible au lieu de l'ignorer", () => {
    expect(verifierCible({ kcal: "beaucoup", proteines: "", bonus: "" })).toEqual({ ok: false, erreur: "Cible invalide" });
  });
  it("refuse un décimal : la cible est un nombre entier", () => {
    expect(verifierCible({ kcal: "2600,5", proteines: "", bonus: "" })).toEqual({ ok: false, erreur: "Cible : un nombre entier" });
  });
});

describe("réglage et brouillon", () => {
  it("reconnaît un réglage actif", () => {
    expect(estReglee(AUCUN)).toBe(false);
    expect(estReglee({ ...AUCUN, proteinesManuellesG: 150 })).toBe(true);
  });
  it("remplit les champs depuis le réglage, vide pour null", () => {
    expect(brouillonDepuisReglage(MAIN)).toEqual({ kcal: "2600", proteines: "160", bonus: "300" });
    expect(brouillonDepuisReglage(AUCUN)).toEqual({ kcal: "", proteines: "", bonus: "" });
  });
});

describe("verifierTourBras", () => {
  it("accepte une mesure, avec virgule", () => {
    expect(verifierTourBras("38,5")).toEqual({ ok: true, tourBrasCm: 38.5 });
  });
  it("efface avec un champ vide", () => {
    expect(verifierTourBras("")).toEqual({ ok: true, tourBrasCm: null });
  });
  it("refuse hors bornes et illisible", () => {
    expect(verifierTourBras(String(PROFIL.TOUR_BRAS_MAX_CM + 1)).ok).toBe(false);
    expect(verifierTourBras("grand").ok).toBe(false);
  });
});

describe("mention de la cible", () => {
  const manuelle = cibleDuJour(CALCULEE, MAIN, true, ENTREE);
  const calculee = cibleDuJour(CALCULEE, AUCUN, true, ENTREE);

  it("ne dit rien d'une cible calculée", () => {
    expect(estManuelle(calculee)).toBe(false);
    expect(mentionCible(calculee)).toBeNull();
    expect(etapesAvecCalculee(calculee)).toBe(calculee.etapes);
  });
  it("dit « réglée à la main » et le bonus d'un jour de séance", () => {
    expect(mentionCible(manuelle)).toBe("réglée à la main · +300 kcal jour de séance");
    expect(mentionCible(cibleDuJour(CALCULEE, MAIN, false, ENTREE))).toBe("réglée à la main");
  });
  it("garde la cible calculée à côté, non appliquée", () => {
    expect(lectureCalculee(manuelle)).toBe(`calculée : ${CALCULEE.kcal.toLocaleString("fr-FR").replace(/ /g, " ")} kcal, non appliquée`);
    const derniere = etapesAvecCalculee(manuelle).at(-1);
    expect(derniere?.nom).toBe("Cible calculée");
    expect(etapesAvecCalculee(manuelle)).toHaveLength(manuelle.etapes.length + 1);
  });
});

describe("apercuReglage", () => {
  it("sans réglage, rend la cible calculée telle quelle", () => {
    expect(apercuReglage(CALCULEE, null, ENTREE)).toEqual({ cibles: CALCULEE, kcalJourDeSeance: null });
    expect(apercuReglage(CALCULEE, AUCUN, ENTREE).cibles).toBe(CALCULEE);
  });
  it("à la main, rend la cible réglée et le total d'un jour de séance", () => {
    const a = apercuReglage(CALCULEE, MAIN, ENTREE);
    expect(a.cibles.kcal).toBe(2600);
    expect(estManuelle(a.cibles)).toBe(true);
    expect(a.kcalJourDeSeance).toBe(2900);
  });
  it("sans bonus, pas de total de jour de séance", () => {
    expect(apercuReglage(CALCULEE, { ...MAIN, bonusSeanceKcal: null }, ENTREE).kcalJourDeSeance).toBeNull();
  });
});
