"use client";

import Link from "next/link";
import { useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { ChampChoix } from "@/components/programme/Champs";
import { optionsExercices } from "@/components/programme/libelles";
import { Button } from "@/components/ui/button";
import { RATTRAPAGE } from "@/core/constants";
import type { Exercice } from "@/lib/training";
import { NotesSeance } from "./NotesSeance";

// Le pied du rattrapage : l'exercice en plus (catalogue et exercices perso, comme dans l'éditeur de programme),
// les notes, puis « Terminé » qui renvoie au bilan. Pas de « Terminer la séance » : elle est déjà finie.

interface PiedRattrapageProps {
  catalogue: readonly Exercice[];
  notes: { valeur: string; onChange: (texte: string) => void; onQuitter: () => void };
  occupe: boolean;
  retour: string;
  onAjouterExercice: (exercice: Exercice) => void;
  onTerminer: () => void;
}

export function PiedRattrapage({ catalogue, notes, occupe, retour, onAjouterExercice, onTerminer }: PiedRattrapageProps) {
  const [choix, setChoix] = useState("");
  const exercice = catalogue.find((e) => e.id === choix);
  return (
    <footer className="carnet__pied" aria-busy={occupe}>
      <section className="surface en-plus en-plus--exercice" aria-label="Ajouter un exercice en plus">
        <ChampChoix id="exercice-en-plus" label={`Un exercice ${RATTRAPAGE.ETIQUETTE_EN_PLUS}, hors programme`} value={choix} onChange={setChoix} options={optionsExercices(catalogue)} vide="Choisir un exercice" />
        <Button
          variant="outline"
          size="lg"
          disabled={!exercice || occupe}
          onClick={() => {
            if (!exercice) return;
            onAjouterExercice(exercice);
            setChoix("");
          }}
        >
          <Picto nom="plus" />
          Ajouter l&apos;exercice
          <span className="en-plus__etiquette">{RATTRAPAGE.ETIQUETTE_EN_PLUS}</span>
        </Button>
      </section>
      <NotesSeance valeur={notes.valeur} onChange={notes.onChange} onQuitter={notes.onQuitter} />
      <div className="seance-detail__actions">
        <Button size="lg" className="carnet__terminer" disabled={occupe} onClick={onTerminer}>Terminé, voir le bilan</Button>
        <Link href={retour} className="calcul__bouton avant__lien">Annuler</Link>
      </div>
    </footer>
  );
}
