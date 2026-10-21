import { ENTRAINEMENT, MATERIEL, TIME } from "@/core/constants";
import { exercice } from "./catalogue";
import { proposer } from "./progression";
import type { Creneau, Exercice, JourProgramme, Programme, Proposition, SerieNotee } from "./types";

// De la journée de programme à la séance à faire : charge proposée, repos, pas de charge, par exercice.

export interface ExercicePlan {
  exerciceId: string;
  nom: string;
  position: number;
  series: number;
  repsMin: number;
  repsMax: number;
  reposS: number;
  incrementKg: number;
  materiel: Exercice["materiel"];
  proposition: Proposition;
  recordE1rm: number | null;
}

export function incrementKg(ex: Exercice): number {
  if (ex.materiel === "machine" && !ex.polyarticulaire) return ENTRAINEMENT.INCREMENT_MACHINE_ISOLATION_KG;
  return ENTRAINEMENT.INCREMENT_KG[ex.materiel];
}

// Barre vide au départ ; ailleurs la charge est à choisir (lest nul au poids du corps).
export function chargeDepart(ex: Exercice): number | null {
  if (ex.materiel === "barre") return MATERIEL.BARRE_KG;
  return ex.materiel === "poids-du-corps" ? 0 : null;
}

// Repos : 2 à 3 min sur les polyarticulaires, plus de croissance qu'à 1 min (Schoenfeld 2016,
// J Strength Cond Res 30:1805) ; 90 s sur l'isolation.
export function reposS(ex: Exercice, creneau: Creneau): number {
  if (!ex.polyarticulaire) return ENTRAINEMENT.REPOS_S.ISOLATION;
  return creneau.repsMin <= ENTRAINEMENT.REPS_LOURDES_MAX ? ENTRAINEMENT.REPOS_S.LOURD : ENTRAINEMENT.REPOS_S.POLYARTICULAIRE;
}

export interface HistoriqueExercice {
  derniereSeance: readonly SerieNotee[];
  recordE1rm: number | null;
}

export function planJour(jour: JourProgramme, historique: ReadonlyMap<string, HistoriqueExercice>): ExercicePlan[] {
  return jour.creneaux.flatMap((creneau, position) => {
    const ex = exercice(creneau.exerciceId);
    if (!ex) return [];
    const passe = historique.get(ex.id);
    const pas = incrementKg(ex);
    return [
      {
        exerciceId: ex.id,
        nom: ex.nom,
        position,
        series: creneau.series,
        repsMin: creneau.repsMin,
        repsMax: creneau.repsMax,
        reposS: reposS(ex, creneau),
        incrementKg: pas,
        materiel: ex.materiel,
        proposition: proposer(creneau, passe?.derniereSeance ?? [], pas, chargeDepart(ex)),
        recordE1rm: passe?.recordE1rm ?? null,
      },
    ];
  });
}

// Durée estimée : chaque série = effort + repos de l'exercice (le dernier repos de la séance ne compte pas).
export function dureeEstimeeMin(plan: readonly ExercicePlan[]): number {
  const secondes = plan.reduce((total, e) => total + e.series * (ENTRAINEMENT.SERIE_EFFORT_S + e.reposS), 0);
  const dernierRepos = plan.at(-1)?.reposS ?? 0;
  return Math.round(Math.max(0, secondes - dernierRepos) / TIME.SECONDS_PER_MINUTE);
}

// La rotation : la journée qui suit la dernière faite, en boucle ; la première si rien n'a été fait.
export function prochainJour(prog: Programme, dernierJourId: string | null): JourProgramme {
  const premier = prog.jours[0];
  if (!premier) throw new Error(`Programme ${prog.id} sans journée`);
  const i = prog.jours.findIndex((j) => j.id === dernierJourId);
  return i < 0 ? premier : (prog.jours[(i + 1) % prog.jours.length] ?? premier);
}
