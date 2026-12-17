import { ENTRAINEMENT } from "@/core/constants";
import { CATALOGUE_DU_CODE, exerciceRequis } from "./catalogue";
import { aUneVersionMaison, jourDuLieu } from "./maison";
import type { CatalogueExercices, JourProgramme, Muscle, Programme } from "./types";

// Volume hebdomadaire par muscle : une série compte 1 pour chaque muscle primaire, 1/2 pour chaque secondaire
// (convention de Pelland 2024, SportRxiv 537, qui compte les séries indirectes pour moitié).
// Une case à cocher (échauffement, cardio) ne compte pas ; un exercice absent du catalogue injecté lève not_found.

export type Volume = Partial<Record<Muscle, number>>;

function ajouter(volume: Volume, muscle: Muscle, series: number): void {
  volume[muscle] = (volume[muscle] ?? 0) + series;
}

export function volumeJour(jour: JourProgramme, catalogue: CatalogueExercices = CATALOGUE_DU_CODE): Volume {
  const volume: Volume = {};
  for (const creneau of jour.creneaux) {
    const ex = exerciceRequis(creneau.exerciceId, catalogue);
    if (ex.aCocher) continue;
    ex.primaires.forEach((m) => ajouter(volume, m, creneau.series));
    ex.secondaires.forEach((m) => ajouter(volume, m, creneau.series * ENTRAINEMENT.PART_SERIE_INDIRECTE));
  }
  return volume;
}

// Chaque jour revient seancesParSemaine / nombre de jours fois par semaine (PPL : 3 jours, 6 séances = 2 tours).
export function volumeHebdo(prog: Programme, catalogue: CatalogueExercices = CATALOGUE_DU_CODE): Volume {
  const tours = prog.seancesParSemaine / prog.jours.length;
  const volume: Volume = {};
  for (const jour of prog.jours) {
    for (const [muscle, series] of Object.entries(volumeJour(jour, catalogue)) as [Muscle, number][]) {
      ajouter(volume, muscle, series * tours);
    }
  }
  return volume;
}

// Le volume d'une liste de créneaux d'un seul lieu, répété `tours` fois par semaine. Un exercice pas encore choisi ne compte pas :
// l'éditeur l'appelle pendant la saisie.
export interface CreneauCompte {
  exerciceId: string;
  series: number;
}

export function volumeCreneaux(creneaux: readonly CreneauCompte[], catalogue: CatalogueExercices, tours = 1): Volume {
  const volume: Volume = {};
  for (const creneau of creneaux) {
    const ex = catalogue.get(creneau.exerciceId);
    if (!ex || ex.aCocher) continue;
    ex.primaires.forEach((m) => ajouter(volume, m, creneau.series * tours));
    ex.secondaires.forEach((m) => ajouter(volume, m, creneau.series * tours * ENTRAINEMENT.PART_SERIE_INDIRECTE));
  }
  return volume;
}

// Combien de fois chaque journée revient par semaine ; un rythme illisible compte une fois chaque journée.
export function toursParSemaine(seancesParSemaine: number | null, nombreDeJours: number): number {
  const seances = seancesParSemaine !== null && seancesParSemaine > 0 ? seancesParSemaine : nombreDeJours;
  return seances / nombreDeJours;
}

export function totalSeries(volume: Volume): number {
  return Object.values(volume).reduce((n, v) => n + v, 0);
}

// Volume hebdomadaire des seules versions maison du programme (les journées sans version maison comptent pour rien).
export function volumeMaisonHebdo(prog: Programme, catalogue: CatalogueExercices = CATALOGUE_DU_CODE): Volume {
  const jours = prog.jours.map((j) => (aUneVersionMaison(j) ? jourDuLieu(j, true) : { ...j, creneaux: [] }));
  return volumeHebdo({ ...prog, jours }, catalogue);
}
