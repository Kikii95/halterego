import type { ReactNode } from "react";
import { Reglet } from "@/components/signature/Reglet";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  // Part mesurée par l'écran (0 à 1) et sa lecture : le réglet se trace jusqu'à elle et l'écrit. Absente : un filet simple
  // (pas de décor sans donnée).
  mesure?: { part: number; etiquette: string } | null;
}

// Au-delà, la lecture n'est plus une étiquette : elle passe en texte courant (capitales espacées = étiquettes courtes).
const ETIQUETTE_MAX = 32;

// L'en-tête d'écran (DA v2 § 2) : titre, lecture en mono, puis le réglet qui se trace.
export function PageHeader({ title, description, action, mesure }: PageHeaderProps) {
  return (
    <header className="entete-ecran">
      <div className="entete-ecran__ligne">
        <div className="entete-ecran__textes">
          <h1 className="titre-ecran">{title}</h1>
          {description ? (
            <p className={description.length <= ETIQUETTE_MAX ? "libelle m-0" : "entete-ecran__lecture"}>{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {mesure == null ? <hr className="filet entete-ecran__filet" /> : <Reglet part={mesure.part} etiquette={mesure.etiquette} />}
    </header>
  );
}
