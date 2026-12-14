import { decrireBilan, type Bilan, type DescriptionLigne, type ExercicePlan } from "@/lib/training";
import { exercicesEffectifs, type EtatCarnet } from "@/lib/training/carnet";

// Ce que le plan du jour sait de chaque exercice (nom, unité, case à cocher, superset) pour lire le bilan de fin :
// le catalogue du code ne connaît pas les exercices personnels ni les variantes.

export function descriptionsDuPlan(etat: EtatCarnet): { exercices: ExercicePlan[]; decrire: (bilan: Bilan) => Bilan } {
  const exercices = [...etat.exercices, ...etat.exercices.flatMap((e) => (e.variante ? [e.variante] : []))];
  const descriptions = new Map<string, DescriptionLigne>(
    exercices.map((e) => [e.exerciceId, { nom: e.nom, unite: e.unite, aCocher: e.aCocher, superset: e.superset }]),
  );
  return { exercices: exercicesEffectifs(etat), decrire: (bilan) => decrireBilan(bilan, descriptions) };
}
