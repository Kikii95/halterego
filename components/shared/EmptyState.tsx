import type { ReactNode } from "react";
import { PlanDeCharge } from "@/components/signature/PlanDeCharge";
import { MATERIEL } from "@/core/constants";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

// État vide de la DA (§ 7) : la barre nue en plan, et ce qui viendra.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="surface etat-vide" data-lueur>
      <PlanDeCharge charge={MATERIEL.BARRE_KG} className="etat-vide__plan" />
      <div className="space-y-2">
        <h2 className="m-0 text-xl font-semibold tracking-tight">{title}</h2>
        {description ? <p className="m-0 text-texte-2">{description}</p> : null}
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
    </section>
  );
}
