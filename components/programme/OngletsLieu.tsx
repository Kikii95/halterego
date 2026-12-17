import { VERSION_MAISON } from "@/core/constants";
import type { Lieu } from "./editeur-forme";

interface OngletsLieuProps {
  id: string;
  lieu: Lieu;
  aMaison: boolean;
  onChoisir: (lieu: Lieu) => void;
}

const ONGLETS: { lieu: Lieu; nom: string }[] = [
  { lieu: "salle", nom: "Salle" },
  { lieu: "maison", nom: VERSION_MAISON.LIBELLE },
];

export function OngletsLieu({ id, lieu, aMaison, onChoisir }: OngletsLieuProps) {
  return (
    <div role="tablist" aria-label="Version de la journée" className="onglets-lieu">
      {ONGLETS.map((o) => (
        <button
          key={o.lieu}
          type="button"
          role="tab"
          id={`${id}-onglet-${o.lieu}`}
          aria-selected={lieu === o.lieu}
          aria-controls={`${id}-panneau`}
          className="onglets-lieu__onglet"
          onClick={() => onChoisir(o.lieu)}
        >
          {o.nom}
          {o.lieu === "maison" && !aMaison ? <span className="onglets-lieu__plus" aria-hidden="true"> +</span> : null}
        </button>
      ))}
    </div>
  );
}
