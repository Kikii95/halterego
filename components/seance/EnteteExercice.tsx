import { formatChrono } from "@/components/signature/AnneauRepos";
import { Picto } from "@/components/signature/Picto";
import { Reglet } from "@/components/signature/Reglet";
import type { ExercicePlan } from "@/lib/training";

// La tête de l'écran : l'exercice, son rang, sa consigne ; flèches pour passer d'un exercice à l'autre.

interface EnteteExerciceProps {
  exercice: ExercicePlan;
  index: number;
  total: number;
  onAller: (index: number) => void;
  // Séries notées / séries prévues de la séance : le réglet se trace jusqu'à leur part et l'écrit.
  faites: number;
  prevues: number;
}

export function EnteteExercice({ exercice, index, total, onAller, faites, prevues }: EnteteExerciceProps) {
  return (
    <header className="carnet__tete entete-ecran">
      <div className="entete-ecran__ligne">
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
      </div>
      <Reglet part={prevues ? faites / prevues : 0} etiquette={`séance · ${faites} / ${prevues} séries`} />
    </header>
  );
}
