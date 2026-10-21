import { ENTRAINEMENT } from "@/core/constants";
import type { SerieNotee } from "./types";

// Charge maximale estimée sur une répétition (e1RM), formule d'Epley : charge × (1 + reps / 30).
// Epley B., Poundage Chart, Boyd Epley Workout, 1985. Au-delà de 12 répétitions l'estimation dérive
// (LeSuer 1997, J Strength Cond Res 11:211) : ces séries ne comptent pas pour les records.

export function e1rm(chargeKg: number, reps: number): number {
  if (reps < 1 || chargeKg <= 0) return 0;
  if (reps === 1) return chargeKg;
  return chargeKg * (1 + reps / ENTRAINEMENT.EPLEY_DIVISEUR);
}

export function comptePourRecord(serie: SerieNotee): boolean {
  return serie.reps >= 1 && serie.reps <= ENTRAINEMENT.E1RM_REPS_MAX && serie.chargeKg > 0;
}

// Meilleure e1RM d'un ensemble de séries (0 si aucune ne compte).
export function meilleureE1rm(series: readonly SerieNotee[]): number {
  return series.filter(comptePourRecord).reduce((max, s) => Math.max(max, e1rm(s.chargeKg, s.reps)), 0);
}

// Une série bat le record si son e1RM dépasse strictement le meilleur passé (aucun passé = pas de record).
export function estRecord(serie: SerieNotee, recordPasse: number | null): boolean {
  if (recordPasse == null || recordPasse <= 0 || !comptePourRecord(serie)) return false;
  return e1rm(serie.chargeKg, serie.reps) > recordPasse;
}
