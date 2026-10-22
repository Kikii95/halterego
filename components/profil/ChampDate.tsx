"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { masque, versFr, versIso } from "./date-fr";

// La date de naissance au format français (JJ/MM/AAAA), en mono : le sélecteur natif suit la langue du navigateur et
// affichait 03/14/2005. La saisie reste en ISO (AAAA-MM-JJ) pour le formulaire ; incomplète, elle est vide.

export function ChampDate({ id, valeur, onChange }: { id: string; valeur: string; onChange: (iso: string) => void }) {
  const [texte, setTexte] = useState(() => versFr(valeur));
  return (
    <span className="champ__saisie champ__saisie--date">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="bday"
        placeholder="JJ/MM/AAAA"
        value={texte}
        onChange={(e) => {
          const t = masque(e.target.value);
          setTexte(t);
          onChange(versIso(t));
        }}
      />
    </span>
  );
}
