import { ageAu } from "./age";
import type { Activite, EntreeNutrition, Objectif, Sexe } from "./types";

// Profil enregistré (ou saisi) → entrée du moteur, l'âge calculé au jour donné.

export interface ProfilNutrition {
  sexe: Sexe;
  naissance: string;
  tailleCm: number;
  poidsKg: number;
  masseGrassePct: number | null;
  activite: Activite;
  objectif: Objectif;
  rythmePctSemaine: number | null;
}

export function entreeDepuisProfil(p: ProfilNutrition, ceJour: string): EntreeNutrition {
  return {
    sexe: p.sexe,
    age: ageAu(p.naissance, ceJour),
    poidsKg: p.poidsKg,
    tailleCm: p.tailleCm,
    masseGrassePct: p.masseGrassePct,
    activite: p.activite,
    objectif: p.objectif,
    rythmePctSemaine: p.rythmePctSemaine,
  };
}

// Date du jour (AAAA-MM-JJ) dans le fuseau du compte.
export function jourCalendaire(timezone: string, maintenant: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(maintenant);
}
