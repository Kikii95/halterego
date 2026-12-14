import { ENTRAINEMENT } from "@/core/constants";
import type { ExercicePlan } from "./plan";

// Déroulé d'une séance (carnet, calculs.js:61-74 et 132-136) : un exercice, ou un superset A puis B tenu ensemble.
// Une zone de la salle vaut pour les exercices qui la suivent, jusqu'à la zone suivante.

export interface ExerciceEtape {
  exercice: ExercicePlan;
  // Rang affiché (1, 2, 3…) ; 0 pour une case à cocher, qu'on ne numérote pas.
  numero: number;
}

export interface EtapeSeance {
  cle: string;
  zone: string | null;
  nouvelleZone: boolean;
  superset: boolean;
  exercices: ExerciceEtape[];
}

export function etapesDeSeance(plan: readonly ExercicePlan[]): EtapeSeance[] {
  const etapes: EtapeSeance[] = [];
  let zone: string | null = null;
  let numero = 0;
  for (const exercice of plan) {
    zone = exercice.zone ?? zone;
    const item: ExerciceEtape = { exercice, numero: exercice.aCocher ? 0 : ++numero };
    const precedente = etapes.at(-1);
    if (exercice.superset === "B" && precedente?.superset) {
      precedente.exercices.push(item);
      continue;
    }
    etapes.push({ cle: exercice.exerciceId, zone, nouvelleZone: false, superset: exercice.superset === "A", exercices: [item] });
  }
  return etapes.map((e, i) => ({ ...e, nouvelleZone: i === 0 || etapes[i - 1]?.zone !== e.zone }));
}

// Repos après une série validée (`faites` la compte) : celui de l'exercice, 0 s dans un superset sauf après B,
// et au moins REPOS_FIN_EXERCICE_S après la dernière série d'un exercice qui a un repos. 0 = pas de minuteur.
export function reposApresSerie(exercice: ExercicePlan, faites: number): number {
  if (exercice.reposS <= 0) return 0;
  return faites >= exercice.series ? Math.max(exercice.reposS, ENTRAINEMENT.REPOS_FIN_EXERCICE_S) : exercice.reposS;
}

export interface SerieAFaire {
  exerciceId: string;
  position: number;
  // Rang de la série dans son exercice, à partir de 1.
  rang: number;
  reposApresS: number;
}

// Les séries d'une étape dans l'ordre où on les fait : un exercice seul, série après série ; un superset en
// alternance A1, B1, A2, B2…, sans repos après A et le repos de B après B.
export function deroulerEtape(etape: EtapeSeance): SerieAFaire[] {
  const longueur = Math.max(...etape.exercices.map((e) => e.exercice.series));
  const rangs = Array.from({ length: longueur }, (_, i) => i + 1);
  return rangs.flatMap((rang) =>
    etape.exercices
      .filter((e) => rang <= e.exercice.series)
      .map((e) => ({ exerciceId: e.exercice.exerciceId, position: e.exercice.position, rang, reposApresS: reposApresSerie(e.exercice, rang) })),
  );
}
