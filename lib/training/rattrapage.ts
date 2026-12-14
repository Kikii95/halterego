import { EDITEUR_PROGRAMME, RATTRAPAGE } from "@/core/constants";
import type { SerieCarnet } from "./carnet";
import { catalogueAvec } from "./catalogue";
import { planJour, type ExercicePlan } from "./plan";
import type { CatalogueExercices, Creneau, Exercice } from "./types";

// Rattraper une séance passée : ce qui était prévu (séries faites ou manquantes) et ce qui est en plus.
// Le prévu vient du programme ; l'en plus est une série au-delà des séries prévues ou un exercice hors de la journée.

export interface SuiviExercice {
  prevues: number;
  faites: number;
  manquantes: number;
  // Séries au-delà des séries prévues ; pour un exercice ajouté, toutes.
  enPlus: number;
}

// Un exercice est en plus quand sa position suit les créneaux de la journée.
export const exerciceEnPlus = (position: number, premierEnPlus: number): boolean => position >= premierEnPlus;

export function suiviExercice(exercice: Pick<ExercicePlan, "series">, faites: readonly unknown[]): SuiviExercice {
  const n = faites.length;
  return { prevues: exercice.series, faites: n, manquantes: Math.max(0, exercice.series - n), enPlus: Math.max(0, n - exercice.series) };
}

// Ce que la prochaine série porte déjà : la charge de la dernière série faite, sinon celle proposée ; les reps proposées.
// C'est le préremplissage de la séance en salle : un toucher valide la série telle quelle.
export function preremplissage(exercice: ExercicePlan, faites: readonly SerieCarnet[]): { chargeKg: number; reps: number } {
  return { chargeKg: faites.at(-1)?.chargeKg ?? exercice.proposition.chargeKg ?? 0, reps: exercice.proposition.repsCible };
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

// Les exercices en plus d'une séance relue : ceux des séries dont la position suit les créneaux de la journée.
// Leurs positions sont resserrées à la suite des créneaux (retirer toutes les séries d'un exercice ajouté ne laisse pas de trou).
export function rangerEnPlus(
  premierEnPlus: number,
  series: readonly SerieCarnet[],
  catalogue: CatalogueExercices,
): { exercices: ExercicePlan[]; series: SerieCarnet[] } {
  const parPosition = new Map<number, string>();
  for (const s of [...series].sort((a, b) => a.numero - b.numero)) {
    if (exerciceEnPlus(s.position, premierEnPlus) && !parPosition.has(s.position)) parPosition.set(s.position, s.exerciceId);
  }
  const anciennes = [...parPosition.keys()].sort((a, b) => a - b).filter((p) => catalogue.has(parPosition.get(p) ?? ""));
  const rang = new Map(anciennes.map((p, i) => [p, premierEnPlus + i]));
  const exercices = anciennes.flatMap((p) => {
    const exercice = catalogue.get(parPosition.get(p) ?? "");
    return exercice ? [planEnPlus(exercice, rang.get(p) ?? p)] : [];
  });
  const rangees = series.flatMap((s) => (!exerciceEnPlus(s.position, premierEnPlus) ? [s] : rang.has(s.position) ? [{ ...s, position: rang.get(s.position) ?? s.position }] : []));
  return { exercices, series: rangees };
}
