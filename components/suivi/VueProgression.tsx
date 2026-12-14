import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import type { ExerciceSuivi, ProgressionVue } from "@/lib/server/services/suivi.service";
import { ChoixExercice } from "./ChoixExercice";
import { CourbeProgression } from "./CourbeProgression";
import { EnteteSuivi } from "./EnteteSuivi";
import { ListeProgression } from "./ListeProgression";
import { ResumeProgression } from "./ResumeProgression";
import { nomMesure } from "./lecture-progression";

interface VueProgressionProps {
  exercices: readonly ExerciceSuivi[];
  // Null quand aucun exercice n'a encore de série notée.
  vue: ProgressionVue | null;
  toutVoir: boolean;
}

// La vue progression : le choix d'un exercice, sa meilleure mesure, sa courbe, ses séances.
export function VueProgression({ exercices, vue, toutVoir }: VueProgressionProps) {
  if (!vue) {
    return (
      <div className="grid gap-6 cascade">
        <EnteteSuivi vue="exercice" description="Aucun exercice noté" />
        <EmptyState
          title="Aucune série validée pour l'instant"
          description="Valide tes séries pendant une séance : chaque exercice aura ici sa courbe de force, ses records et ses séances."
          action={
            <Link href="/seance" className="calcul__bouton avant__lien">
              Commencer une séance
            </Link>
          }
        />
      </div>
    );
  }
  const { exercice, points } = vue;
  const meilleure = exercice.unite === "s" ? vue.meilleureDureeS : vue.meilleureE1rmKg;
  const nb = exercices.length;
  return (
    <div className="grid gap-6 cascade">
      <EnteteSuivi vue="exercice" description={`${nb} exercice${nb > 1 ? "s" : ""} noté${nb > 1 ? "s" : ""} · ${nomMesure(exercice.unite)}`} />
      <ChoixExercice exercices={exercices} choisi={exercice.id} />
      <div className="suivi">
        <div className="suivi__colonne">
          <ResumeProgression points={points} unite={exercice.unite} meilleure={meilleure} meilleureChargeKg={vue.meilleureChargeKg} />
          <CourbeProgression points={points} unite={exercice.unite} />
        </div>
        <ListeProgression points={points} unite={exercice.unite} exerciceId={exercice.id} toutVoir={toutVoir} />
      </div>
    </div>
  );
}
