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

// Les trois réglages nullables du profil (ADR-0005 § 3). Tout à null = cible calculée, sans bonus.
export interface ReglageCible {
  kcalManuelle: number | null;
  proteinesManuellesG: number | null;
  bonusSeanceKcal: number | null;
}

export type SourceCible = "calculee" | "manuelle";

export interface CibleDuJour extends Cibles {
  source: SourceCible;
  bonusKcal: number;
  cibleCalculeeKcal: number;
}

// Produit du stock (db/schema/stock.ts) : kcal et protéines pour 100 g, ou par unité si `unite` est posée.
export interface ProduitStock {
  nom: string;
  kcal: number;
  proteines: number;
  unite: string | null;
}

// Ligne de repas libre issue du stock : glucides et lipides restent absents, le stock ne les connaît pas.
export interface LigneRepasStock {
  nom: string;
  kcal: number;
  proteinesG: number;
  glucidesG: number | null;
  lipidesG: number | null;
}
