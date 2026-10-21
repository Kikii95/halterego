import type { NUTRITION } from "@/core/constants";

export type Sexe = "homme" | "femme";
export type Activite = keyof typeof NUTRITION.ACTIVITE;
export type Objectif = keyof typeof NUTRITION.RYTHME_DEFAUT_PCT;

export interface EntreeNutrition {
  sexe: Sexe;
  age: number;
  poidsKg: number;
  tailleCm: number;
  masseGrassePct: number | null;
  activite: Activite;
  objectif: Objectif;
  // Variation de poids visée, en % du poids par semaine (négatif = perte). Null = rythme par défaut de l'objectif.
  rythmePctSemaine: number | null;
}

// Une étape du calcul telle que l'app l'affiche : nom, formule aux valeurs substituées, résultat.
export interface Etape {
  nom: string;
  formule: string;
  resultat: string;
}

export type FormuleMetabolisme = "mifflin" | "cunningham";

export interface Cibles {
  metabolismeBase: number;
  formuleMetabolisme: FormuleMetabolisme;
  depenseDepart: number;
  // Dépense retenue pour la cible : celle de départ, ou celle du dernier bilan.
  depense: number;
  depenseMesuree: boolean;
  rythmePctSemaine: number;
  rythmeBorne: boolean;
  ecartJour: number;
  kcal: number;
  proteinesG: number;
  lipidesG: number;
  glucidesG: number;
  etapes: Etape[];
  alertes: string[];
}
