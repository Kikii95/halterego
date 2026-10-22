import type { ReactNode } from "react";
import { Reglet } from "@/components/signature/Reglet";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  // Part mesurée par l'écran (0 à 1) : le réglet se trace jusqu'à elle. Absente : graduation seule.
  mesure?: number | null;
}

// L'en-tête d'écran (DA v2 § 2) : titre, lecture en mono, puis le réglet qui se trace.
export function PageHeader({ title, description, action, mesure }: PageHeaderProps) {
  return (
    <header className="entete-ecran">
      <div className="entete-ecran__ligne">
        <div className="entete-ecran__textes">
          <h1 className="titre-ecran">{title}</h1>
          {description ? <p className="libelle m-0">{description}</p> : null}
        </div>
        {action}
      </div>
      <Reglet part={mesure} />
    </header>
  );
}
