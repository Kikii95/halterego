import type { ReactNode } from "react";
import { BarreChargee } from "@/components/signature/BarreChargee";
import { MATERIEL } from "@/core/constants";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

// État vide de la DA (§ 7) : la barre nue, sans disque, et ce qui viendra.
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="boitier etat-vide">
      <BarreChargee charge={MATERIEL.BARRE_KG} className="etat-vide__barre" />
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-extrabold uppercase">{title}</h2>
        {description ? <p className="m-0 text-craie-2">{description}</p> : null}
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
    </section>
  );
}
