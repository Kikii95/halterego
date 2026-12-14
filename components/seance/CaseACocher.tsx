import { PointSerie } from "@/components/signature/PointSerie";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import type { ExercicePlan } from "@/lib/training";

// Échauffement, cardio : ni charge, ni répétitions, ni record. Une case, faite ou pas.

interface CaseACocherProps {
  exercice: ExercicePlan;
  fait: boolean;
  onBasculer: () => void;
}

export function CaseACocher({ exercice, fait, onBasculer }: CaseACocherProps) {
  return (
    <section className="surface case" data-lueur aria-label={`À cocher : ${exercice.nom}`}>
      <div className="case__tete">
        <span className="libelle">À cocher</span>
        <span className="case__etat">
          <PointSerie etat={fait ? "valide" : "a-faire"} />
          <span className="libelle">{fait ? "Fait" : "Pas fait"}</span>
        </span>
      </div>
      <p className="case__nom">{exercice.sousTitre ?? exercice.nom}</p>
      <Button size="lg" variant={fait ? "outline" : "default"} className="case__action" onClick={onBasculer}>
        {fait ? "Défaire" : (<><Picto nom="coche" /> Marquer fait</>)}
      </Button>
    </section>
  );
}
