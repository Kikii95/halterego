"use client";

import { useEffect, useRef, useState } from "react";
import { rechercherAction, rechercherOffAction } from "@/app/(app)/repas/actions";
import { JOURNAL } from "@/core/constants";
import type { Aliment } from "@/lib/foods";

// Recherche à la frappe dans tes aliments et Ciqual (délai court, réponse périmée ignorée) ;
// Open Food Facts seulement à la demande (bouton ou touche Entrée).

export interface EtatRecherche {
  requete: string;
  setRequete: (q: string) => void;
  resultats: Aliment[];
  off: Aliment[] | null;
  enCours: boolean;
  offEnCours: boolean;
  erreur: string | null;
  chercherOff: () => void;
  active: boolean;
}

export function useRecherche(): EtatRecherche {
  const [requete, setRequeteBrute] = useState("");
  const [resultats, setResultats] = useState<Aliment[]>([]);
  const [off, setOff] = useState<Aliment[] | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [offEnCours, setOffEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const derniere = useRef(0);
  const active = requete.trim().length >= JOURNAL.RECHERCHE_MIN_CARACTERES;

  useEffect(() => {
    if (!active) return;
    const numero = ++derniere.current;
    const minuteur = setTimeout(async () => {
      setEnCours(true);
      const r = await rechercherAction(requete);
      if (numero !== derniere.current) return;
      setEnCours(false);
      setResultats(r.data ?? []);
      setErreur(r.ok ? null : (r.error ?? "Recherche impossible"));
    }, JOURNAL.RECHERCHE_DELAI_MS);
    return () => clearTimeout(minuteur);
  }, [requete, active]);

  const setRequete = (q: string) => {
    setRequeteBrute(q);
    setOff(null);
    if (q.trim().length < JOURNAL.RECHERCHE_MIN_CARACTERES) setResultats([]);
  };

  const chercherOff = async () => {
    if (!active || offEnCours) return;
    setOffEnCours(true);
    const r = await rechercherOffAction(requete);
    setOffEnCours(false);
    setOff(r.data ?? []);
    setErreur(r.ok ? null : (r.error ?? "Open Food Facts ne répond pas"));
  };

  return { requete, setRequete, resultats, off, enCours, offEnCours, erreur, chercherOff, active };
}
