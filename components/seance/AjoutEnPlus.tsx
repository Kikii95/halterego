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

export function AjoutEnPlus({ exercice, faites, onAjouter }: AjoutEnPlusProps) {
  const prevues = exercice.series;
  return (
    <section className="surface en-plus en-plus--serie" aria-label={`Série en plus · ${exercice.nom}`}>
      <p className="en-plus__etat">
        {prevues > 0 ? `${faites} série${faites > 1 ? "s" : ""} sur ${prevues} prévues : rien à rattraper.` : `${faites} série${faites > 1 ? "s" : ""} notée${faites > 1 ? "s" : ""}.`}
      </p>
      <Button variant="outline" size="lg" className="en-plus__bouton" onClick={onAjouter}>
        <Picto nom="plus" />
        Ajouter une série
        <span className="en-plus__etiquette">{RATTRAPAGE.ETIQUETTE_EN_PLUS}</span>
      </Button>
    </section>
  );
}
