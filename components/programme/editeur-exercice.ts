import type { Exercice, Materiel, Muscle, Unite } from "@/lib/training";
import type { ExercicePersoEntree } from "@/lib/validation/programme";
import { identifiantPerso } from "./editeur-ordre";

// Le formulaire d'un exercice personnel et son entrée dans le schéma partagé.

export interface ExerciceForme {
  id: string | null;
  nom: string;
  primaires: Muscle[];
  secondaires: Muscle[];
  materiel: Materiel;
  polyarticulaire: boolean;
  unite: Unite;
  aCocher: boolean;
}

export const exerciceNeuf = (): ExerciceForme => ({
  id: null,
  nom: "",
  primaires: [],
  secondaires: [],
  materiel: "machine",
  polyarticulaire: false,
  unite: "reps",
  aCocher: false,
});

export const formeDepuisExercice = (e: Exercice): ExerciceForme => ({
  id: e.id,
  nom: e.nom,
  primaires: [...e.primaires],
  secondaires: [...e.secondaires],
  materiel: e.materiel,
  polyarticulaire: e.polyarticulaire,
  unite: e.unite ?? "reps",
  aCocher: e.aCocher ?? false,
});

// Ajoute le muscle s'il manque, le retire s'il y est.
export const basculer = <T>(liste: readonly T[], valeur: T): T[] => (liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur]);

// Un muscle est principal ou secondaire, jamais les deux (il compterait une série et demie).
export function choisirMuscle(forme: ExerciceForme, role: "primaires" | "secondaires", muscle: Muscle): ExerciceForme {
  const autre = role === "primaires" ? "secondaires" : "primaires";
  return { ...forme, [role]: basculer(forme[role], muscle), [autre]: forme[autre].filter((m) => m !== muscle) };
}

export function entreeDepuisExercice(f: ExerciceForme, pris: ReadonlySet<string>): ExercicePersoEntree {
  return {
    id: f.id ?? identifiantPerso(f.nom, pris),
    nom: f.nom,
    primaires: f.aCocher ? [] : f.primaires,
    secondaires: f.aCocher ? [] : f.secondaires,
    materiel: f.materiel,
    polyarticulaire: f.polyarticulaire,
    unite: f.aCocher ? "reps" : f.unite,
    aCocher: f.aCocher,
  };
}
