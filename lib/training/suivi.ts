import { ENTRAINEMENT, PLANNING, TIME } from "@/core/constants";
import { decalerJour, dernierJourSemaine, jourCalendaire } from "@/lib/nutrition";
import { uniteDe } from "./catalogue";
import { comptePourRecord, e1rm } from "./e1rm";
import type { CatalogueExercices, Exercice, Muscle } from "./types";

// Suivi des séances faites. Mêmes définitions que le carnet (calculs-suivi.js:6-79) : une série validée compte pour son
// muscle, une case à cocher ne compte jamais, le repère est de 10 à 20 séries par muscle et par semaine, une semaine va
// du lundi au dimanche dans le fuseau du compte, le tonnage est charge × reps. Écart assumé : le carnet n'a qu'un groupe
// par exercice ; ici un muscle secondaire compte pour moitié, comme le volume du programme (volume.ts).

// Ordre d'affichage du carnet (calculs-suivi.js:5), ischios et fessiers séparés comme dans le catalogue.
export const MUSCLES_SUIVI: readonly Muscle[] = [
  "pectoraux",
  "dos",
  "epaules",
  "biceps",
  "triceps",
  "avant-bras",
  "quadriceps",
  "ischios",
  "fessiers",
  "mollets",
  "abdominaux",
];

export type ZoneVolume = "sous" | "dans" | "au-dessus";

export interface VolumeMuscle {
  muscle: Muscle;
  series: number;
  zone: ZoneVolume;
}

// Une série validée, avec le début de sa séance (le jour du compte s'en déduit, jamais d'un fuseau du serveur).
export interface SerieDuSuivi {
  seanceId: string;
  debutA: Date;
  exerciceId: string;
  chargeKg: number;
  reps: number;
}

export interface SemaineSuivi {
  lundi: string;
  seances: number;
  prevues: number;
  series: number;
  tonnage: number;
  // Tonnage de la semaine face à la plus lourde des semaines affichées, de 0 à 1.
  part: number;
  muscles: VolumeMuscle[];
}

export interface OptionsSemaines {
  aujourdHui: string;
  fuseau: string;
  semaines: number;
  // Jours prévus au planning actuel (le carnet compare toutes les semaines à ce nombre).
  prevues: number;
}

function zoneDe(series: number): ZoneVolume {
  const { MIN, MAX } = ENTRAINEMENT.VOLUME_CIBLE_SERIES;
  if (series < MIN) return "sous";
  return series > MAX ? "au-dessus" : "dans";
}

// Séries par muscle : 1 par muscle primaire, la moitié par muscle secondaire ; les cases à cocher et les exercices inconnus n'y comptent pas.
export function seriesParMuscle(series: readonly SerieDuSuivi[], catalogue: CatalogueExercices): VolumeMuscle[] {
  const compte = new Map<Muscle, number>();
  const ajouter = (muscle: Muscle, n: number) => compte.set(muscle, (compte.get(muscle) ?? 0) + n);
  for (const s of series) {
    const ex = catalogue.get(s.exerciceId);
    if (!ex || ex.aCocher) continue;
    ex.primaires.forEach((m) => ajouter(m, 1));
    ex.secondaires.forEach((m) => ajouter(m, ENTRAINEMENT.PART_SERIE_INDIRECTE));
  }
  return MUSCLES_SUIVI.map((muscle) => {
    const n = compte.get(muscle) ?? 0;
    return { muscle, series: n, zone: zoneDe(n) };
  });
}

// Une case à cocher n'a ni série ni tonnage ; un exercice en secondes a des séries mais pas de tonnage (charge × secondes n'a pas de sens).
const compteUneSerie = (ex: Exercice | undefined) => !ex?.aCocher;
const compteDansLeTonnage = (ex: Exercice | undefined) => !ex || (!ex.aCocher && uniteDe(ex) === "reps");

function lundiDuJour(jour: string): string {
  return dernierJourSemaine(jour, PLANNING.LUNDI);
}

function resumerSemaine(lundi: string, series: readonly SerieDuSuivi[], catalogue: CatalogueExercices, prevues: number) {
  const faites = series.filter((s) => compteUneSerie(catalogue.get(s.exerciceId)));
  const tonnage = series
    .filter((s) => compteDansLeTonnage(catalogue.get(s.exerciceId)))
    .reduce((t, s) => t + s.chargeKg * s.reps, 0);
  return {
    lundi,
    seances: new Set(series.map((s) => s.seanceId)).size,
    prevues,
    series: faites.length,
    tonnage,
    muscles: seriesParMuscle(series, catalogue),
  };
}

// Les n dernières semaines, la courante d'abord ; une semaine sans séance existe, à zéro.
export function semainesDuSuivi(series: readonly SerieDuSuivi[], catalogue: CatalogueExercices, options: OptionsSemaines): SemaineSuivi[] {
  const { aujourdHui, fuseau, semaines, prevues } = options;
  const lundiCourant = lundiDuJour(aujourdHui);
  const parLundi = new Map<string, SerieDuSuivi[]>();
  for (const s of series) {
    const lundi = lundiDuJour(jourCalendaire(fuseau, s.debutA));
    parLundi.set(lundi, [...(parLundi.get(lundi) ?? []), s]);
  }
  const resumes = Array.from({ length: semaines }, (_, i) => {
    const lundi = decalerJour(lundiCourant, -i * TIME.DAYS_PER_WEEK);
    return resumerSemaine(lundi, parLundi.get(lundi) ?? [], catalogue, prevues);
  });
  const max = Math.max(0, ...resumes.map((s) => s.tonnage));
  return resumes.map((s) => ({ ...s, part: max > 0 ? s.tonnage / max : 0 }));
}

export interface PointProgression {
  seanceId: string;
  jour: string;
  series: number;
  meilleureChargeKg: number;
  // Meilleure série de la séance : la plus haute e1RM (séries de 1 à 12 reps), ou la plus longue tenue d'un exercice en secondes.
  meilleureSerie: { chargeKg: number; reps: number } | null;
  e1rmKg: number | null;
  dureeMaxS: number | null;
  // Écart avec la séance précédente de l'exercice (null à la première, ou si l'une des deux n'a pas de mesure).
  ecart: number | null;
  // Mesure de la séance face à la meilleure de l'historique, de 0 à 1.
  part: number;
  // Vrai pour la première séance qui atteint la meilleure mesure (un record se bat, il ne s'égale pas).
  record: boolean;
}

interface Mesure {
  meilleureSerie: { chargeKg: number; reps: number } | null;
  e1rmKg: number | null;
  dureeMaxS: number | null;
}

function mesurerSeance(series: readonly SerieDuSuivi[], ex: Exercice): Mesure {
  if (uniteDe(ex) === "s") {
    const longue = series.reduce<SerieDuSuivi | null>((m, s) => (!m || s.reps > m.reps ? s : m), null);
    return { meilleureSerie: longue ? { chargeKg: longue.chargeKg, reps: longue.reps } : null, e1rmKg: null, dureeMaxS: longue?.reps ?? null };
  }
  let meilleure: { chargeKg: number; reps: number; e1rm: number } | null = null;
  for (const s of series) {
    if (!comptePourRecord({ chargeKg: s.chargeKg, reps: s.reps })) continue;
    const valeur = e1rm(s.chargeKg, s.reps);
    if (!meilleure || valeur > meilleure.e1rm) meilleure = { chargeKg: s.chargeKg, reps: s.reps, e1rm: valeur };
  }
  return {
    meilleureSerie: meilleure ? { chargeKg: meilleure.chargeKg, reps: meilleure.reps } : null,
    e1rmKg: meilleure?.e1rm ?? null,
    dureeMaxS: null,
  };
}

const valeurDe = (m: Mesure) => m.e1rmKg ?? m.dureeMaxS;

interface SeanceDeLExercice {
  seanceId: string;
  debutA: Date;
  series: SerieDuSuivi[];
}

// Les séries rangées par séance, de la plus ancienne à la plus récente.
function parSeance(series: readonly SerieDuSuivi[]): SeanceDeLExercice[] {
  const groupes = new Map<string, SeanceDeLExercice>();
  for (const s of series) {
    const groupe = groupes.get(s.seanceId) ?? { seanceId: s.seanceId, debutA: s.debutA, series: [] };
    groupe.series.push(s);
    groupes.set(s.seanceId, groupe);
  }
  return [...groupes.values()].sort((a, b) => a.debutA.getTime() - b.debutA.getTime());
}

// Progression d'un exercice : une ligne par séance où il a une série, la plus récente d'abord (carnet, calculs-suivi.js:41-49).
export function progressionExercice(series: readonly SerieDuSuivi[], ex: Exercice, fuseau: string): PointProgression[] {
  const seances = parSeance(series).map((s) => ({ ...s, mesure: mesurerSeance(s.series, ex) }));
  const valeurs = seances.map((s) => valeurDe(s.mesure));
  const max = Math.max(0, ...valeurs.map((v) => v ?? 0));
  const premierRecord = max > 0 ? valeurs.findIndex((v) => v === max) : -1;
  const points = seances.map((s, i): PointProgression => {
    const valeur = valeurs[i] ?? null;
    const avant = i > 0 ? (valeurs[i - 1] ?? null) : null;
    return {
      seanceId: s.seanceId,
      jour: jourCalendaire(fuseau, s.debutA),
      series: s.series.length,
      meilleureChargeKg: Math.max(0, ...s.series.map((x) => x.chargeKg)),
      ...s.mesure,
      ecart: valeur != null && avant != null ? valeur - avant : null,
      part: valeur != null && max > 0 ? valeur / max : 0,
      record: i === premierRecord,
    };
  });
  return points.reverse();
}
