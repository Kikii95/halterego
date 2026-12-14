import type { REPAS } from "./repas";

export type SourceAliment = "ciqual" | "off" | "perso" | "libre";
export type Repas = (typeof REPAS)[number];

// Énergie (kcal) et macros (g) : pour 100 g dans un aliment, en total dans un apport.
export interface Nutriments {
  kcal: number;
  proteines: number;
  glucides: number;
  lipides: number;
}

export interface Aliment extends Nutriments {
  source: SourceAliment;
  // Code Ciqual, code-barres Open Food Facts ou id de l'aliment perso.
  ref: string;
  nom: string;
  // Groupe Ciqual ou marque.
  detail: string | null;
  portionG: number | null;
}

// Une ligne du journal : l'aliment figé au moment de la saisie (si la source change, le passé ne bouge pas).
export interface LigneJournal {
  id: string;
  repas: Repas;
  source: SourceAliment;
  ref: string;
  nom: string;
  quantiteG: number;
  pour100: Nutriments;
  // Repas libre seulement : un champ laissé vide à la saisie (inconnu, pas 0).
  inconnus?: { glucides: boolean; lipides: boolean };
}
