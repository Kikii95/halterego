import Link from "next/link";
import { estPersonnel } from "@/components/programme/editeur-ordre";
import { VERSION_MAISON } from "@/core/constants";

interface InterrupteurMaisonProps {
  actif: boolean;
  disponible: boolean;
  programmeId: string;
  onChange: (maison: boolean) => void;
}

export function InterrupteurMaison({ actif, disponible, programmeId, onChange }: InterrupteurMaisonProps) {
  if (!disponible) {
    return (
      <p className="lieu lieu--absent">
        <span className="libelle">Pas de version maison</span>
        {estPersonnel(programmeId) ? <Link href={`/seance/programme/${programmeId}`} className="lieu__lien">Ajouter dans le programme</Link> : null}
      </p>
    );
  }
  return (
    <button type="button" role="switch" aria-checked={actif} className="lieu lieu--interrupteur" onClick={() => onChange(!actif)}>
      <span className="lieu__valeur">{VERSION_MAISON.LIBELLE}</span>
      <span className="lieu__piste" aria-hidden="true"><span className="lieu__bouton" /></span>
    </button>
  );
}
