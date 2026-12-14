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
        <span className="libelle">{fait ? "Fait" : "Pas fait"}</span>
      </div>
      <p className="case__nom">Ni charge ni répétitions à noter.</p>
      <Button size="lg" variant={fait ? "outline" : "default"} className="case__action" role="checkbox" aria-checked={fait} onClick={onBasculer}>
        <span className={fait ? "case__boite case__boite--faite" : "case__boite"} aria-hidden>
          {fait ? <Picto nom="coche" /> : null}
        </span>
        {fait ? "Défaire" : "Marquer fait"}
      </Button>
    </section>
  );
}
