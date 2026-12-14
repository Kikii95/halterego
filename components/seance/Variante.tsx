import { Button } from "@/components/ui/button";
import type { ExercicePlan } from "@/lib/training";

// « Poste pris ? » : la variante prend la place de l'exercice, et le rend. Plus de bascule dès qu'une série est notée.

interface VarianteProps {
  base: ExercicePlan;
  active: boolean;
  commencee: boolean;
  onBasculer: () => void;
}

export function Variante({ base, active, commencee, onBasculer }: VarianteProps) {
  const variante = base.variante;
  if (!variante) return null;
  if (commencee) {
    return active ? <p className="variante__etat libelle">Variante · {variante.nom} (poste pris)</p> : null;
  }
  return (
    <Button variant="outline" size="lg" className="variante" onClick={onBasculer}>
      {active ? `Revenir à : ${base.nom}` : `Poste pris ? Passer à : ${variante.nom}`}
    </Button>
  );
}
