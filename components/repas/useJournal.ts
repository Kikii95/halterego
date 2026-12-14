"use client";

import { useState } from "react";
import { ajouterLigneAction } from "@/app/(app)/repas/actions";
import { quantiteParDefaut, type Aliment, type Repas } from "@/lib/foods";
import type { AlimentRecent, Journee } from "@/lib/server/services/journal.service";
import type { RepasLibreEnvoye } from "./repas-libre";
import { useLignesJournal } from "./useLignesJournal";

// L'état de l'écran Repas : le repas où l'on ajoute, l'aliment choisi et sa quantité ; les écritures sont dans useLignesJournal.

export interface Selection {
  aliment: Aliment;
  quantiteG: number;
}

const estRecent = (a: Aliment): a is AlimentRecent => "derniereQuantiteG" in a;

export function useJournal(journee: Journee, alimentInitial: Aliment | null) {
  const [repas, setRepas] = useState<Repas>(journee.repasPropose);
  const [selection, setSelection] = useState<Selection | null>(
    alimentInitial ? { aliment: alimentInitial, quantiteG: quantiteParDefaut(alimentInitial.portionG, null) } : null,
  );
  const [libre, setLibre] = useState(false);
  const { executer, ajouterLibre: ecrireLibre, ...lignes } = useLignesJournal(journee.jour);

  const choisir = (aliment: Aliment) => {
    const derniere = estRecent(aliment) ? aliment.derniereQuantiteG : null;
    setSelection({ aliment, quantiteG: quantiteParDefaut(aliment.portionG, derniere) });
  };

  const ajouter = () => {
    if (!selection) return;
    const { aliment, quantiteG } = selection;
    const saisie = { id: crypto.randomUUID(), jour: journee.jour, repas, source: aliment.source, ref: aliment.ref, quantiteG };
    setSelection(null);
    executer(() => ajouterLigneAction(saisie));
  };

  const ajouterLibre = (saisie: RepasLibreEnvoye) => {
    setLibre(false);
    setRepas(saisie.repas);
    ecrireLibre(saisie);
  };

  return {
    ...lignes,
    libre,
    ouvrirLibre: () => setLibre(true),
    fermerLibre: () => setLibre(false),
    ajouterLibre,
    repas,
    setRepas,
    selection,
    setQuantite: (quantiteG: number) => setSelection((s) => (s ? { ...s, quantiteG } : s)),
    choisir,
    annuler: () => setSelection(null),
    ajouter,
  };
}

export type Journal = ReturnType<typeof useJournal>;
