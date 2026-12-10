import type { Fiche } from "@/lib/propositions/fiche";
import type { Repas } from "@/lib/foods/types";
import type { JourProgramme } from "@/lib/training/types";

// Formes de l'export du carnet une fois lu (design/carnet-muscu/src/js/donnees.js:121-124) et lignes prêtes pour les dépôts.
// Les lignes n'ont pas d'identifiant de compte : le service l'ajoute.

export const COLLECTIONS_CARNET = [
  "logs",
  "plan",
  "meals",
  "stock",
  "weights",
  "programmes",
  "seances_externes",
] as const;
export type CollectionCarnet = (typeof COLLECTIONS_CARNET)[number];

export interface AltCarnet {
  id: string;
  lo?: number;
  hi?: number;
  kg?: number;
  tip?: string;
  q?: string;
  n?: string;
}

export interface ExCarnet {
  id: string;
  n: string;
  g?: string;
  unit?: "s";
  chk?: boolean;
  s?: number;
  lo?: number;
  hi?: number;
  kg?: number;
  rest?: number;
  ss?: "A" | "B";
  tip?: string;
  q?: string;
  sub?: string;
  alt?: AltCarnet;
}

export type ElementCarnet = { z: string } | ExCarnet;

export interface ProgrammeCarnet {
  cle: string;
  name: string;
  ordre: number;
  ex: readonly ElementCarnet[];
}

export interface SerieLue {
  // Rang dans le tableau d'origine : sert à dériver l'identifiant, donc stable d'un passage à l'autre.
  index: number;
  kg: number;
  reps: number;
}

export interface LogLu {
  id: string;
  date: string;
  session: string;
  start: number | null;
  end: number | null;
  notes: string | null;
  varianteNotee: boolean;
  sets: { exerciceId: string; series: SerieLue[] }[];
}

export interface RepasLu {
  id: string;
  date: string;
  nom: string;
  kcal: number;
  proteines: number;
  slot: string | null;
  ts: number | null;
}

export interface ProduitLu {
  id: string;
  nom: string;
  quantite: string;
  categorie: string | null;
  kcal: number | null;
  proteines: number | null;
  unite: string | null;
}

export interface PeseeLue {
  date: string;
  kg: number;
}

export interface ReglagesLus {
  kcal: number | null;
  prot: number | null;
  bonus: number | null;
  arm: number | null;
  sessions: number | null;
}

export interface Ecarts {
  collections: Record<CollectionCarnet, number>;
  seriesNonValidees: number;
  seriesIllisibles: number;
  creneauxIllisibles: number;
  variantesIllisibles: number;
  planningInconnu: number;
  blocsDeFicheEcartes: number;
}

export interface ExportLu {
  logs: LogLu[];
  plan: Record<number, string>;
  meals: RepasLu[];
  stock: ProduitLu[];
  weights: PeseeLue[];
  settings: ReglagesLus;
  programmes: ProgrammeCarnet[];
  fiches: Fiche[];
  ecarts: Ecarts;
}

export interface SeanceLigne {
  id: string;
  programmeId: string;
  jourId: string;
  debutA: Date;
  finA: Date | null;
  notes: string | null;
}

export interface SerieLigne {
  id: string;
  seanceId: string;
  exerciceId: string;
  position: number;
  numero: number;
  chargeKg: number;
  reps: number;
  faiteA: Date;
}

export interface RepasLigne {
  id: string;
  jour: string;
  repas: Repas;
  source: "libre";
  ref: "libre";
  nom: string;
  quantiteG: number;
  kcal: number;
  proteines: number;
  glucides: null;
  lipides: null;
  createdAt: Date;
}

export interface ProduitLigne {
  id: string;
  nom: string;
  quantite: string;
  categorie: string;
  kcal: number;
  proteines: number;
  unite: string | null;
}

export interface PeseeLigne {
  jour: string;
  poidsKg: number;
}

export interface PlanningLigne {
  programmeId: string;
  jourSemaine: number;
  jourId: string;
}

export interface ExercicePersoLigne {
  id: string;
  nom: string;
  primaires: string[];
  secondaires: string[];
  materiel: string;
  polyarticulaire: boolean;
  unite: "reps" | "s";
  aCocher: boolean;
}

export interface ProgrammePersoLigne {
  id: string;
  nom: string;
  description: string;
  seancesParSemaine: number;
  jours: JourProgramme[];
}

export interface ContenuFiche {
  titre: string;
  pour?: string;
  duree?: string;
  chapeau?: string;
  note?: string;
  regles: string[];
  eviter: string[];
  questions: { q: string | null; r: string | null }[];
  blocs: { nom: string | null; ex: Record<string, string>[] }[];
}

export interface FicheLigne {
  id: string;
  titre: string;
  contenu: ContenuFiche;
  creeA?: Date;
}
