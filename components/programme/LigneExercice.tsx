import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { LIBELLE_MUSCLE, type Exercice, type Programme } from "@/lib/training";
import { LIBELLE_MATERIEL } from "./libelles";

// Un exercice personnel en ligne : son nom, ce qu'il travaille, les programmes qui le citent, ses gestes.

function resume(e: Exercice): string {
  if (e.aCocher) return "Case à cocher";
  const muscles = e.primaires.map((m) => LIBELLE_MUSCLE[m]).join(", ");
  return [muscles, LIBELLE_MATERIEL[e.materiel], e.unite === "s" ? "en secondes" : null].filter(Boolean).join(" · ");
}

interface LigneExerciceProps {
  exercice: Exercice;
  citants: readonly Programme[];
  occupe: boolean;
  onModifier: () => void;
  onSupprimer: () => void;
}

export function LigneExercice({ exercice, citants, occupe, onModifier, onSupprimer }: LigneExerciceProps) {
  return (
    <li className="produit">
      <div className="produit__texte">
        <span className="produit__nom">{exercice.nom}</span>
        <span className="produit__quantite">{resume(exercice)}</span>
        <span className="produit__valeurs">{citants.length > 0 ? `Dans : ${citants.map((p) => p.nom).join(", ")}` : "Dans aucun programme"}</span>
      </div>
      <div className="produit__actions">
        <Button type="button" variant="outline" size="lg" onClick={onModifier}>Modifier</Button>
        <Button type="button" variant="destructive" size="icon-lg" disabled={occupe} onClick={onSupprimer} aria-label={`Supprimer l'exercice ${exercice.nom}`}><Picto nom="corbeille" /></Button>
      </div>
    </li>
  );
}
