import { z } from "zod";
import { NUTRITION, PROFIL } from "@/core/constants";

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

export type ProfilSaisi = z.infer<typeof profilSchema>;
