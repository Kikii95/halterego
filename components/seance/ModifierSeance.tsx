"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { BlocExerciceEdition } from "./BlocExerciceEdition";
import { NotesSeance } from "./NotesSeance";
import { useEditionSeance } from "./useEditionSeance";

// Modifier une séance passée : chaque exercice de sa journée (même sans série), les notes, puis retour au détail.
// Les gestes partent aussitôt vers le serveur ; le détail relu au retour montre le bilan à jour.

interface ModifierSeanceProps {
  seanceId: string;
  exercices: ExercicePlan[];
  series: SerieCarnet[];
  notes: string;
  retour: string;
}

// Un exercice dont des séries ont été notées sous l'identifiant de sa variante est à la variante.
function effectif(e: ExercicePlan, series: SerieCarnet[]): ExercicePlan {
  const v = e.variante;
  return v && series.some((s) => s.position === e.position && s.exerciceId === v.exerciceId) ? v : e;
}

export function ModifierSeance({ seanceId, exercices, series: initiales, notes: notesInitiales, retour }: ModifierSeanceProps) {
  const router = useRouter();
  const ed = useEditionSeance(seanceId, initiales, notesInitiales);
  const terminer = async () => {
    await ed.envoyerNotes();
    router.push(retour);
    router.refresh();
  };
  return (
    <div className="edition" aria-busy={ed.attente}>
      {exercices.filter((e) => !e.aCocher).map((base) => {
        const ex = effectif(base, ed.series);
        return (
          <BlocExerciceEdition
            key={base.position}
            exercice={ex}
            faites={ed.series.filter((s) => s.position === base.position).sort((a, b) => a.numero - b.numero)}
            cible={ed.cible}
            onChoisir={ed.choisir}
            onValider={(charge, reps) => void ed.valider(ex, charge, reps)}
            onRetirer={(id) => void ed.retirer(id)}
            attente={ed.attente}
          />
        );
      })}
      <NotesSeance valeur={ed.notes} onChange={ed.noter} onQuitter={() => void ed.envoyerNotes()} />
      <div className="seance-detail__actions">
        <Button size="lg" className="edition__terminer" onClick={() => void terminer()}>Terminé, voir le bilan</Button>
        <Link href={retour} className="calcul__bouton avant__lien">Annuler</Link>
      </div>
    </div>
  );
}
