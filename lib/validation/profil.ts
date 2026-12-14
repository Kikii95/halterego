import { z } from "zod";
import { CIBLE_MANUELLE, NUTRITION, PROFIL } from "@/core/constants";

const ACTIVITES = Object.keys(NUTRITION.ACTIVITE) as [keyof typeof NUTRITION.ACTIVITE, ...(keyof typeof NUTRITION.ACTIVITE)[]];
const OBJECTIFS = Object.keys(NUTRITION.RYTHME_DEFAUT_PCT) as [keyof typeof NUTRITION.RYTHME_DEFAUT_PCT, ...(keyof typeof NUTRITION.RYTHME_DEFAUT_PCT)[]];

const nombreEntre = (min: number, max: number, nom: string) =>
  z.number({ message: `${nom} manquant` }).min(min, `${nom} : ${min} minimum`).max(max, `${nom} : ${max} maximum`);

export const profilSchema = z.object({
  sexe: z.enum(["homme", "femme"]),
  naissance: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de naissance invalide"),
  tailleCm: nombreEntre(PROFIL.TAILLE_MIN_CM, PROFIL.TAILLE_MAX_CM, "Taille"),
  poidsKg: nombreEntre(PROFIL.POIDS_MIN_KG, PROFIL.POIDS_MAX_KG, "Poids"),
  masseGrassePct: nombreEntre(PROFIL.MASSE_GRASSE_MIN_PCT, PROFIL.MASSE_GRASSE_MAX_PCT, "Masse grasse").nullable(),
  activite: z.enum(ACTIVITES),
  objectif: z.enum(OBJECTIFS),
  rythmePctSemaine: z.number().min(-NUTRITION.RYTHME_MAX_PERTE_PCT).max(NUTRITION.RYTHME_MAX_PRISE_PCT).nullable(),
});

const entierEntre = (min: number, max: number, nom: string) =>
  z.number({ message: `${nom} invalide` }).int(`${nom} : un nombre entier`).min(min, `${nom} : ${min} minimum`).max(max, `${nom} : ${max} maximum`);

// Cible réglée à la main : une valeur hors bornes est refusée ici (le moteur, lui, la ramènerait à la borne).
// null = pas de réglage. Un bonus sans cible à la main ne changerait rien : on le refuse plutôt que de le garder muet.
export const cibleManuelleSchema = z
  .object({
    kcalManuelle: entierEntre(CIBLE_MANUELLE.KCAL_MIN, CIBLE_MANUELLE.KCAL_MAX, "Cible").nullable(),
    proteinesManuellesG: entierEntre(CIBLE_MANUELLE.PROTEINES_MIN_G, CIBLE_MANUELLE.PROTEINES_MAX_G, "Protéines").nullable(),
    bonusSeanceKcal: entierEntre(CIBLE_MANUELLE.BONUS_MIN_KCAL, CIBLE_MANUELLE.BONUS_MAX_KCAL, "Bonus").nullable(),
  })
  .refine((c) => !c.bonusSeanceKcal || c.kcalManuelle != null, {
    message: "Le bonus s'ajoute à une cible réglée à la main : règle d'abord la cible",
    path: ["bonusSeanceKcal"],
  });

export const tourBrasSchema = z.object({
  tourBrasCm: nombreEntre(PROFIL.TOUR_BRAS_MIN_CM, PROFIL.TOUR_BRAS_MAX_CM, "Tour de bras").nullable(),
});

export type ProfilSaisi = z.infer<typeof profilSchema>;
export type CibleManuelleSaisie = z.infer<typeof cibleManuelleSchema>;
