import type { ENTRAINEMENT } from "@/core/constants";
import type { Etape } from "@/lib/nutrition";

export type { Etape };

export type Muscle =
  | "pectoraux"
  | "dos"
  | "epaules"
  | "biceps"
  | "triceps"
  | "quadriceps"
  | "ischios"
  | "fessiers"
  | "mollets"
  | "abdominaux"
  | "avant-bras";

export type Materiel = keyof typeof ENTRAINEMENT.INCREMENT_KG;

// `reps` : les chiffres saisis sont des répétitions ; `s` : des secondes (gainage).
export type Unite = "reps" | "s";

export interface Exercice {
  id: string;
  nom: string;
  primaires: readonly Muscle[];
  secondaires: readonly Muscle[];
  materiel: Materiel;
  polyarticulaire: boolean;
  unite?: Unite;
  // Échauffement, cardio : une case à cocher, ni charge, ni répétitions, ni record, ni volume.
  aCocher?: boolean;
}

// Le catalogue du compte : exercices du code et exercices personnels, injecté dans le moteur.
export type CatalogueExercices = ReadonlyMap<string, Exercice>;

// Exercice de remplacement quand le poste est pris ; les champs absents reprennent ceux du créneau (fourchette)
// ou du nouvel exercice (charge de départ).
export interface VarianteCreneau {
  exerciceId: string;
  repsMin?: number;
  repsMax?: number;
  chargeDepartKg?: number | null;
  consigne?: string | null;
  geste?: string | null;
}

// Un exercice dans une journée de programme : séries et fourchette de répétitions visées.
// Les champs facultatifs gardent valides les programmes du code.
export interface Creneau {
  exerciceId: string;
  series: number;
  repsMin: number;
  repsMax: number;
  reposS?: number | null;
  chargeDepartKg?: number | null;
  // « A » ouvre un superset, « B » le ferme : A puis B se font en alternance, repos après B seulement.
  superset?: "A" | "B" | null;
  // Zone de la salle (cage à squat, poulies…) : change d'une étape à l'autre.
  zone?: string | null;
  consigne?: string | null;
  // Lien « voir le geste » (adresse ou recherche vidéo).
  geste?: string | null;
  sousTitre?: string | null;
  variante?: VarianteCreneau | null;
}

export interface JourProgramme {
  id: string;
  nom: string;
  creneaux: readonly Creneau[];
  // Version au poids du corps de la journée : absente ou null = pas de version maison.
  maison?: readonly Creneau[] | null;
}

export interface Programme {
  id: string;
  nom: string;
  description: string;
  seancesParSemaine: number;
  jours: readonly JourProgramme[];
}

// Une série telle que notée : charge (kg, par haltère ou lest ajouté au poids du corps) et répétitions.
export interface SerieNotee {
  chargeKg: number;
  reps: number;
}

export type MotifProgression = "premiere" | "monte" | "progresse" | "consolide" | "allege" | "maintien";

export interface Proposition {
  chargeKg: number | null;
  repsCible: number;
  motif: MotifProgression;
  etapes: Etape[];
}
