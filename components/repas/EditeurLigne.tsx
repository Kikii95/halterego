"use client";

import { useState } from "react";
import { Pas } from "@/components/seance/Pas";
import { Button } from "@/components/ui/button";
import { JOURNAL } from "@/core/constants";
import { apportsLigne, type LigneJournal } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";

// Corriger une ligne : la quantité au pouce, ou la retirer. Rien n'est écrit avant « Enregistrer ».

interface EditeurLigneProps {
  ligne: LigneJournal;
  onEnregistrer: (quantiteG: number) => void;
  onRetirer: () => void;
  onFermer: () => void;
}

export function EditeurLigne({ ligne, onEnregistrer, onRetirer, onFermer }: EditeurLigneProps) {
  const [quantiteG, setQuantite] = useState(ligne.quantiteG);
  const kcal = apportsLigne({ pour100: ligne.pour100, quantiteG }).kcal;
  return (
    <div className="editeur-ligne">
      <Pas libelle={`${ligne.nom} · ${nombre(kcal)} kcal`} valeur={quantiteG} pas={JOURNAL.QUANTITE_PAS_G} min={1} max={JOURNAL.QUANTITE_MAX_G} unite="g" onChange={setQuantite} />
      <div className="editeur-ligne__actions">
        <Button type="button" variant="destructive" onClick={onRetirer}>
          Retirer
        </Button>
        <Button type="button" variant="outline" onClick={onFermer}>
          Annuler
        </Button>
        <Button
          type="button"
          onClick={() => {
            if (quantiteG !== ligne.quantiteG) onEnregistrer(quantiteG);
            onFermer();
          }}
        >
          Enregistrer
        </Button>
      </div>
    </div>
  );
}
