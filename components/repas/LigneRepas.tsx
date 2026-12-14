"use client";

import { apportsLigne, type LigneJournal } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import { AjoutLibre } from "./AjoutLibre";
import { EditeurLigne } from "./EditeurLigne";
import { estLibre, type RepasLibreEnvoye } from "./repas-libre";

// Une ligne d'un repas : `nom — g — kcal`, touchable pour corriger. Un repas libre n'a pas de quantité (« libre » à la place)
// et se corrige par son nom, ses kcal et ses protéines.

interface LigneRepasProps {
  ligne: LigneJournal;
  kcalRepas: number;
  edition: boolean;
  onOuvrir: () => void;
  onFermer: () => void;
  gestes: GestesLigne;
}

export interface GestesLigne {
  onModifier: (id: string, quantiteG: number) => void;
  onModifierLibre: (id: string, saisie: RepasLibreEnvoye) => void;
  onSupprimer: (ligne: LigneJournal) => void;
}

export function LigneRepas({ ligne, kcalRepas, edition, onOuvrir, onFermer, gestes }: LigneRepasProps) {
  const { onModifier, onModifierLibre, onSupprimer } = gestes;
  const kcal = apportsLigne(ligne).kcal;
  const retirer = () => {
    onFermer();
    onSupprimer(ligne);
  };
  if (edition && estLibre(ligne)) {
    return (
      <AjoutLibre
        repas={ligne.repas}
        ligne={ligne}
        onEnregistrer={(saisie) => {
          onModifierLibre(ligne.id, saisie);
          onFermer();
        }}
        onAnnuler={onFermer}
        onRetirer={retirer}
      />
    );
  }
  if (edition) return <EditeurLigne ligne={ligne} onEnregistrer={(q) => onModifier(ligne.id, q)} onRetirer={retirer} onFermer={onFermer} />;
  return (
    <button
      type="button"
      className="ligne-repas"
      onClick={onOuvrir}
      aria-label={`Corriger ${ligne.nom}`}
      style={{ "--part": kcal / Math.max(1, kcalRepas) } as React.CSSProperties}
    >
      <span className="ligne-repas__nom">{ligne.nom}</span>
      <span className="chiffre ligne-repas__g">{estLibre(ligne) ? "libre" : `${nombre(ligne.quantiteG)} g`}</span>
      <span className="chiffre ligne-repas__kcal">{nombre(kcal)}</span>
    </button>
  );
}
