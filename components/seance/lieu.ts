import type { ExercicePlan } from "@/lib/training";

export interface ListesDuLieu {
  exercices: ExercicePlan[];
  dureeMin: number;
  exercicesMaison: ExercicePlan[] | null;
  dureeMinMaison: number | null;
}

export function listeDuLieu(listes: ListesDuLieu, maison: boolean): { exercices: ExercicePlan[]; dureeMin: number } {
  if (maison && listes.exercicesMaison && listes.dureeMinMaison !== null) {
    return { exercices: listes.exercicesMaison, dureeMin: listes.dureeMinMaison };
  }
  return { exercices: listes.exercices, dureeMin: listes.dureeMin };
}

export const aUneVersionMaisonEtat = (listes: Pick<ListesDuLieu, "exercicesMaison">) => !!listes.exercicesMaison?.length;
