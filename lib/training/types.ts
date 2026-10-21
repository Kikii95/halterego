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
  | "abdominaux";

export type Materiel = keyof typeof ENTRAINEMENT.INCREMENT_KG;

export interface Exercice {
  id: string;
  nom: string;
  primaires: readonly Muscle[];
  secondaires: readonly Muscle[];
  materiel: Materiel;
  polyarticulaire: boolean;
}

// Un exercice dans une journée de programme : séries et fourchette de répétitions visées.
export interface Creneau {
  exerciceId: string;
  series: number;
  repsMin: number;
  repsMax: number;
}

export interface JourProgramme {
  id: string;
  nom: string;
  creneaux: readonly Creneau[];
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

export type MotifProgression = "premiere" | "monte" | "progresse" | "consolide" | "allege";

export interface Proposition {
  chargeKg: number | null;
  repsCible: number;
  motif: MotifProgression;
  etapes: Etape[];
}
