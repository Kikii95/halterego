"use client";

import { useId, useState, type ChangeEvent, type DragEvent } from "react";
import { Picto } from "@/components/signature/Picto";

interface DepotFichierProps {
  fichier: { nom: string; taille: string } | null;
  occupe: boolean;
  statut?: string;
  onChoisir: (fichier: File) => void;
}

// Le dépôt du fichier d'export : un champ fichier réel (clavier, lecteur d'écran) habillé en zone, qui accepte aussi le glisser-déposer.
export function DepotFichier({ fichier, occupe, statut, onChoisir }: DepotFichierProps) {
  const id = useId();
  const [survol, setSurvol] = useState(false);

  const surChoix = (event: ChangeEvent<HTMLInputElement>) => {
    const choisi = event.target.files?.[0];
    event.target.value = "";
    if (choisi) onChoisir(choisi);
  };
  const surDepot = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setSurvol(false);
    const depose = event.dataTransfer.files[0];
    if (depose && !occupe) onChoisir(depose);
  };

  return (
    <label
      htmlFor={id}
      className="depot"
      data-survol={survol || undefined}
      data-occupe={occupe || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setSurvol(true);
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={surDepot}
    >
      <input id={id} type="file" accept=".json,application/json" className="depot__champ" disabled={occupe} onChange={surChoix} />
      <Picto nom="telecharger" className="depot__picto" aria-hidden />
      <span className="depot__textes">
        <span className="depot__titre">{fichier ? "Choisir un autre fichier" : "Choisir le fichier d'export du carnet"}</span>
        <span className="depot__aide">
          {statut ? (
            statut
          ) : fichier ? (
            <>
              <span className="depot__nom">{fichier.nom}</span> · {fichier.taille}
            </>
          ) : (
            "Un fichier .json, ou dépose-le ici."
          )}
        </span>
      </span>
    </label>
  );
}
