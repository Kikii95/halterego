import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { RATTRAPAGE } from "@/core/constants";
import type { ExercicePlan } from "@/lib/training";

// Rattrapage : l'exercice est complet, une série de plus se demande (mise en avant, étiquetée « en plus »).

interface AjoutEnPlusProps {
  exercice: ExercicePlan;
  faites: number;
  onAjouter: () => void;
}

const pluriel = (n: number, mot: string): string => (n > 1 ? `${mot}s` : mot);

// « 2 séries sur 3 prévues » pour un exercice prévu, « 1 série notée » pour un exercice ajouté.
function etatDeLExercice(faites: number, prevues: number): string {
  if (prevues > 0) return `${faites} ${pluriel(faites, "série")} sur ${prevues} prévues : rien à rattraper.`;
  return `${faites} ${pluriel(faites, "série")} ${pluriel(faites, "notée")}.`;
}

export function AjoutEnPlus({ exercice, faites, onAjouter }: AjoutEnPlusProps) {
  return (
    <section className="surface en-plus en-plus--serie" aria-label={`Série en plus · ${exercice.nom}`}>
      <p className="en-plus__etat">{etatDeLExercice(faites, exercice.series)}</p>
      <Button variant="outline" size="lg" className="en-plus__bouton" onClick={onAjouter}>
        <Picto nom="plus" />
        Ajouter une série
        <span className="en-plus__etiquette">{RATTRAPAGE.ETIQUETTE_EN_PLUS}</span>
      </Button>
    </section>
  );
}
