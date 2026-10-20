import { PROFIL } from "@/core/constants";
import type { Activite, Objectif, ProfilNutrition, Sexe } from "@/lib/nutrition";

// État du formulaire : les champs numériques restent du texte tant qu'on tape (virgule acceptée).

export interface SaisieProfil {
  sexe: Sexe | null;
  naissance: string;
  tailleCm: string;
  poidsKg: string;
  masseGrassePct: string;
  activite: Activite | null;
  objectif: Objectif | null;
  rythmePctSemaine: number | null;
}

export const SAISIE_VIDE: SaisieProfil = {
  sexe: null,
  naissance: "",
  tailleCm: "",
  poidsKg: "",
  masseGrassePct: "",
  activite: null,
  objectif: null,
  rythmePctSemaine: null,
};

function texte(n: number | null): string {
  return n == null ? "" : String(n).replace(".", ",");
}

export function saisieDepuisProfil(p: ProfilNutrition | null): SaisieProfil {
  if (!p) return SAISIE_VIDE;
  return {
    ...p,
    tailleCm: texte(p.tailleCm),
    poidsKg: texte(p.poidsKg),
    masseGrassePct: texte(p.masseGrassePct),
  };
}

function lireNombre(s: string): number | null {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() === "" || Number.isNaN(n) ? null : n;
}

function dans(n: number | null, min: number, max: number): n is number {
  return n != null && n >= min && n <= max;
}

// Profil complet et dans les bornes, sinon null (l'aperçu attend).
export function profilDepuisSaisie(s: SaisieProfil): ProfilNutrition | null {
  const taille = lireNombre(s.tailleCm);
  const poids = lireNombre(s.poidsKg);
  const mg = lireNombre(s.masseGrassePct);
  if (!s.sexe || !s.activite || !s.objectif || !/^\d{4}-\d{2}-\d{2}$/.test(s.naissance)) return null;
  if (!dans(taille, PROFIL.TAILLE_MIN_CM, PROFIL.TAILLE_MAX_CM) || !dans(poids, PROFIL.POIDS_MIN_KG, PROFIL.POIDS_MAX_KG)) return null;
  const mgValide = dans(mg, PROFIL.MASSE_GRASSE_MIN_PCT, PROFIL.MASSE_GRASSE_MAX_PCT) ? mg : null;
  return {
    sexe: s.sexe,
    naissance: s.naissance,
    tailleCm: taille,
    poidsKg: poids,
    masseGrassePct: mgValide,
    activite: s.activite,
    objectif: s.objectif,
    rythmePctSemaine: s.rythmePctSemaine,
  };
}
