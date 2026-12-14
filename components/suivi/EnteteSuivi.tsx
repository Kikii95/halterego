import { PageHeader } from "@/components/shared/PageHeader";
import { NavSuivi, type VueSuivi } from "./NavSuivi";

interface EnteteSuiviProps {
  vue: VueSuivi;
  description: string;
  mesure?: { part: number; etiquette: string } | null;
}

// L'en-tête commun des trois vues : titre, lecture, réglet quand l'écran mesure, puis le choix de la vue.
export function EnteteSuivi({ vue, description, mesure }: EnteteSuiviProps) {
  return (
    <div className="grid gap-4">
      <PageHeader title="Suivi" description={description} mesure={mesure} />
      <NavSuivi actif={vue} />
    </div>
  );
}
