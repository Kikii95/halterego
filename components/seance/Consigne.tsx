import { Picto } from "@/components/signature/Picto";
import { lienGeste, type ExercicePlan } from "@/lib/training";

// La consigne de l'exercice (sous-titre, texte) et le lien « voir le geste » : l'adresse du créneau, sinon une recherche vidéo.

export function Consigne({ exercice }: { exercice: ExercicePlan }) {
  const { sousTitre, consigne, geste, nom } = exercice;
  return (
    <div className="consigne">
      {sousTitre ? <p className="consigne__sous">{sousTitre}</p> : null}
      {consigne ? <p className="consigne__texte">{consigne}</p> : null}
      <a className="consigne__geste" href={lienGeste(geste, nom)} target="_blank" rel="noopener noreferrer">
        Voir le geste
        <span className="sr-only"> de {nom} (nouvel onglet)</span>
        <Picto nom="chevron" className="size-4" />
      </a>
    </div>
  );
}
