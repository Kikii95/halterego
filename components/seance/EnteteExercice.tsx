import { RATTRAPAGE } from "@/core/constants";
import { formatChrono } from "@/components/signature/AnneauRepos";
import { Picto } from "@/components/signature/Picto";
import { Reglet } from "@/components/signature/Reglet";
import { uniteFourchette, type EtapeSeance, type ExercicePlan } from "@/lib/training";
import { Consigne } from "./Consigne";

// La tête de l'écran : la zone de la salle, l'étape (un exercice ou un superset), sa consigne et le lien du geste ;
// flèches pour passer d'une étape à l'autre.

interface EnteteExerciceProps {
  etape: EtapeSeance;
  // L'exercice dont c'est le tour : sa fourchette, son repos et sa consigne.
  exercice: ExercicePlan;
  index: number;
  total: number;
  onAller: (index: number) => void;
  // Séries notées / séries prévues de la séance : le réglet se trace jusqu'à leur part et l'écrit.
  avancement: { faites: number; prevues: number };
  // « À la maison » quand la séance se fait chez soi.
  lieu?: string | null;
}

function reglage(e: ExercicePlan): string {
  if (e.aCocher) return "à cocher";
  if (e.series === 0) return RATTRAPAGE.ETIQUETTE_EN_PLUS;
  const repos = e.reposS > 0 ? `repos ${formatChrono(e.reposS)}` : "enchaîne";
  return `${e.series} × ${e.repsMin}–${e.repsMax}${uniteFourchette(e.unite)} · ${repos}`;
}

export function EnteteExercice({ etape, exercice, index, total, onAller, avancement, lieu }: EnteteExerciceProps) {
  const { faites, prevues } = avancement;
  const noms = etape.exercices.map((e) => e.exercice.nom).join(" + ");
  return (
    <header className="carnet__tete entete-ecran">
      <div className="entete-ecran__ligne">
        <div className="grid gap-1.5">
          <span className="libelle">
            {etape.zone ? `${etape.zone} · ` : ""}Étape {index + 1} sur {total}
          </span>
          {lieu ? <span className="marque-maison">{lieu}</span> : null}
          <h1 className="titre-ecran">{noms}</h1>
          <span className="carnet__consigne chiffre">{reglage(exercice)}</span>
        </div>
        <nav className="carnet__fleches" aria-label="Étapes">
          <button type="button" className="carnet__fleche" disabled={index === 0} onClick={() => onAller(index - 1)} aria-label="Étape précédente">
            <Picto nom="chevron" className="carnet__fleche--retour" />
          </button>
          <button type="button" className="carnet__fleche" disabled={index >= total - 1} onClick={() => onAller(index + 1)} aria-label="Étape suivante">
            <Picto nom="chevron" />
          </button>
        </nav>
      </div>
      <Consigne exercice={exercice} />
      <Reglet part={prevues ? faites / prevues : 0} etiquette={`séance · ${faites} / ${prevues} séries`} />
    </header>
  );
}
