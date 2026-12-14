"use client";

import { useState } from "react";
import { useEcrituresStock } from "./useEcrituresStock";

// L'état de l'écran Stock : la recherche, le produit qu'on corrige ou dont on fait un repas ; les écritures sont dans useEcrituresStock.

export const NOUVEAU = "nouveau";

export function useStock(jour: string) {
  const [requete, setRequete] = useState("");
  const [edition, setEdition] = useState<string | null>(null);
  const [repasDe, setRepasDe] = useState<string | null>(null);
  const ecritures = useEcrituresStock(jour, { editionFermee: () => setEdition(null), repasFerme: () => setRepasDe(null) });

  return {
    requete,
    setRequete,
    edition,
    repasDe,
    ...ecritures,
    ouvrirEdition: (id: string) => {
      setRepasDe(null);
      setEdition(id);
    },
    ouvrirRepas: (id: string) => {
      setEdition(null);
      setRepasDe(id);
    },
    fermer: () => {
      setEdition(null);
      setRepasDe(null);
    },
  };
}

export type StockEtat = ReturnType<typeof useStock>;
