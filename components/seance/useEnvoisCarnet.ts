"use client";

import type { Dispatch } from "react";
import { ECRITURE_SEANCE } from "@/lib/offline/seance";
import { serieAFaire, serieNotee, type ActionCarnet, type EtatCarnet } from "@/lib/training/carnet";

type Envoyer = (endpoint: string, input: unknown) => Promise<void>;
export interface EnteteSeance {
  id: string;
  programmeId: string;
  jourId: string;
  debutA: string;
  maison: boolean;
}

// Les gestes du carnet qui partent dans la file hors ligne : l'écran répond d'abord, l'envoi suit.
export function useEnvoisCarnet(
  etat: EtatCarnet,
  notes: string,
  base: { entete: EnteteSeance | null; heure: () => string },
  io: { dispatch: Dispatch<ActionCarnet>; envoyer: Envoyer },
) {
  const { entete, heure } = base;
  const { dispatch, envoyer } = io;

  // Les notes ne partent qu'une fois la séance ouverte côté serveur (par sa première série).
  const envoyerNotes = (texte: string) => {
    if (entete && etat.series.length > 0) void envoyer(ECRITURE_SEANCE.NOTES, { seanceId: entete.id, notes: texte });
  };

  const valider = (chargeKg: number, reps: number) => {
    const prochaine = serieAFaire(etat);
    if (!prochaine || !entete) return;
    const serie = serieNotee(etat, prochaine, { id: crypto.randomUUID(), chargeKg, reps, faiteA: heure() });
    dispatch({ type: "valider", serie, maintenant: Date.now() });
    void envoyer(ECRITURE_SEANCE.SERIE, { seance: entete, serie });
    if (etat.series.length === 0 && notes.trim()) void envoyer(ECRITURE_SEANCE.NOTES, { seanceId: entete.id, notes });
  };

  const supprimer = (id: string) => {
    dispatch({ type: "supprimer", id });
    void envoyer(ECRITURE_SEANCE.SUPPRIMER, { serieId: id });
  };

  const terminer = () => {
    if (!etat.seanceId) return;
    dispatch({ type: "terminer" });
    if (etat.series.length === 0) return;
    envoyerNotes(notes);
    void envoyer(ECRITURE_SEANCE.TERMINER, { seanceId: etat.seanceId, finA: heure() });
  };

  return { envoyerNotes: () => envoyerNotes(notes), valider, supprimer, terminer };
}
