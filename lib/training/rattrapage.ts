import { EDITEUR_PROGRAMME, RATTRAPAGE } from "@/core/constants";
import type { SerieCarnet } from "./carnet";
import { catalogueAvec } from "./catalogue";
import { planJour, type ExercicePlan } from "./plan";
import type { CatalogueExercices, Creneau, Exercice } from "./types";

// Rattraper une séance passée : ce qui était prévu (séries faites ou manquantes) et ce qui est en plus.
// Le prévu vient du programme ; l'en plus est une série au-delà des séries prévues ou un exercice hors de la journée.

// Un exercice est en plus quand sa position suit les créneaux de la journée.
export const exerciceEnPlus = (position: number, premierEnPlus: number): boolean => position >= premierEnPlus;

// La place d'un exercice ajouté : après la plus haute position connue de la séance et après le dernier créneau.
// Les positions sont stables : retirer un exercice ne décale jamais les autres, et une place libérée n'est pas reprise.
export function positionEnPlusSuivante(premierEnPlus: number, positions: readonly number[]): number {
  return Math.max(premierEnPlus - 1, ...positions) + 1;
}

// Séries prévues faites sur la journée (l'en plus ne gonfle pas la progression), et séries prévues en tout.
export function progressionPrevue(exercices: readonly ExercicePlan[], series: readonly SerieCarnet[]): { faites: number; prevues: number } {
  const prevues = exercices.reduce((n, e) => n + e.series, 0);
  const faites = exercices.reduce((n, e) => n + Math.min(e.series, series.filter((s) => s.position === e.position).length), 0);
  return { faites, prevues };
}

// Un exercice du catalogue ajouté hors programme : zéro série prévue, pas de repos, proposé comme au premier jour.
export function planEnPlus(exercice: Exercice, position: number): ExercicePlan {
  const d = EDITEUR_PROGRAMME;
  const secondes = exercice.unite === "s";
  const creneau: Creneau = {
    exerciceId: exercice.id,
    series: d.SERIES_DEFAUT,
    repsMin: secondes ? d.SECONDES_MIN_DEFAUT : d.REPS_MIN_DEFAUT,
    repsMax: secondes ? d.SECONDES_MAX_DEFAUT : d.REPS_MAX_DEFAUT,
  };
  const catalogue: CatalogueExercices = catalogueAvec([exercice]);
  const [plan] = planJour({ id: "en-plus", nom: RATTRAPAGE.ZONE_EN_PLUS, creneaux: [creneau] }, new Map(), { catalogue });
  if (!plan) throw new Error("plan en plus vide");
  return { ...plan, position, series: 0, reposS: 0, zone: RATTRAPAGE.ZONE_EN_PLUS, superset: null, variante: null };
}

// Les exercices en plus d'une séance relue : ceux des séries dont la position suit les créneaux de la journée, dans l'ordre
// de leur position (qui reste celle où ils ont été ajoutés). Un exercice qui a quitté le catalogue est écarté avec ses séries.
export function rangerEnPlus(
  premierEnPlus: number,
  series: readonly SerieCarnet[],
  catalogue: CatalogueExercices,
): { exercices: ExercicePlan[]; series: SerieCarnet[] } {
  const parPosition = new Map<number, Exercice>();
  for (const s of [...series].sort((a, b) => a.numero - b.numero)) {
    const exercice = catalogue.get(s.exerciceId);
    if (exerciceEnPlus(s.position, premierEnPlus) && exercice && !parPosition.has(s.position)) parPosition.set(s.position, exercice);
  }
  const exercices = [...parPosition].sort(([a], [b]) => a - b).map(([position, exercice]) => planEnPlus(exercice, position));
  const gardees = series.filter((s) => !exerciceEnPlus(s.position, premierEnPlus) || parPosition.has(s.position));
  return { exercices, series: gardees };
}
