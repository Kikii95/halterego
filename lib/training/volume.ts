import { ENTRAINEMENT } from "@/core/constants";
import { CATALOGUE_DU_CODE, exerciceRequis } from "./catalogue";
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
