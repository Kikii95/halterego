import { formatChrono } from "@/components/signature/AnneauRepos";
import { Picto } from "@/components/signature/Picto";
import type { ExercicePlan } from "@/lib/training";

// La tête de l'écran : l'exercice, son rang, sa consigne ; flèches pour passer d'un exercice à l'autre.

interface EnteteExerciceProps {
  exercice: ExercicePlan;
  index: number;
  total: number;
  onAller: (index: number) => void;
}

export function EnteteExercice({ exercice, index, total, onAller }: EnteteExerciceProps) {
  return (
    <header className="seance__tete carnet__tete">
      <div className="grid gap-1.5">
        <span className="libelle">Exo {index + 1} sur {total}</span>
        <h1 className="titre-ecran">{exercice.nom}</h1>
        <span className="carnet__consigne chiffre">
          {exercice.series} × {exercice.repsMin}–{exercice.repsMax} · repos {formatChrono(exercice.reposS)}
        </span>
      </div>
      <nav className="carnet__fleches" aria-label="Exercices">
        <button type="button" className="carnet__fleche" disabled={index === 0} onClick={() => onAller(index - 1)} aria-label="Exercice précédent">
          <Picto nom="chevron" className="carnet__fleche--retour" />
        </button>
        <button type="button" className="carnet__fleche" disabled={index >= total - 1} onClick={() => onAller(index + 1)} aria-label="Exercice suivant">
          <Picto nom="chevron" />
        </button>
      </nav>
    </header>
  );
}
