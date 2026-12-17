import type { Exercice, Materiel } from "@/lib/training";
import type { OptionChoix } from "./Champs";
import { estPersonnel } from "./editeur-ordre";

export const LIBELLE_MATERIEL: Record<Materiel, string> = {
  barre: "Barre",
  halteres: "Haltères",
  machine: "Machine",
  poulie: "Poulie",
  "poids-du-corps": "Poids du corps",
  autre: "Autre",
};

// Les deux bornes d'une fourchette, selon ce que mesure l'exercice : répétitions ou secondes.
export const etiquettesFourchette = (secondes: boolean) => (secondes ? { min: "Min (s)", max: "Max (s)" } : { min: "Reps min", max: "Reps max" });

const GROUPE_PERSO = "Mes exercices";
const GROUPE_CODE = "Catalogue";

const parNom = (a: Exercice, b: Exercice) => a.nom.localeCompare(b.nom, "fr");

export function nomExercice(exercices: readonly Exercice[], id: string): string {
  return exercices.find((e) => e.id === id)?.nom ?? id;
}

function nomChoix(e: Exercice): string {
  if (e.aCocher) return `${e.nom} (case à cocher)`;
  return e.unite === "s" ? `${e.nom} (secondes)` : e.nom;
}

// Les exercices à choisir : les tiens d'abord, puis le catalogue, chacun par ordre alphabétique.
export function optionsExercices(exercices: readonly Exercice[]): OptionChoix[] {
  const triés = [...exercices].sort(parNom);
  const choix = (e: Exercice, groupe: string): OptionChoix => ({ valeur: e.id, nom: nomChoix(e), groupe });
  return [
    ...triés.filter((e) => estPersonnel(e.id)).map((e) => choix(e, GROUPE_PERSO)),
    ...triés.filter((e) => !estPersonnel(e.id)).map((e) => choix(e, GROUPE_CODE)),
  ];
}

// Les exercices d'une version maison : le catalogue au poids du corps, et les tiens (que tu sais faire chez toi).
export const optionsMaison = (exercices: readonly Exercice[]): OptionChoix[] =>
  optionsExercices(exercices.filter((e) => estPersonnel(e.id) || e.materiel === "poids-du-corps"));
