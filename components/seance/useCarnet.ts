"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { ECRITURE_SEANCE, repriseLocale } from "@/lib/offline/seance";
import { allQueued } from "@/lib/offline/queue";
import { carnet, etatInitial, serieAFaire, serieNotee, type SerieCarnet } from "@/lib/training/carnet";
import { decalageJourPasseMs, type ExercicePlan } from "@/lib/training";
import { useFileSeance } from "./useFileSeance";

// Le carnet côté téléphone : l'état vit ici, chaque geste part dans la file hors ligne puis vers le serveur.
// Réseau ou pas, l'écran répond aussitôt ; la file rejoue dans l'ordre dès que le réseau revient.

export interface InitCarnet {
  programmeId: string;
  jourId: string;
  // Le jour de la séance (aujourd'hui, ou un jour passé choisi) et le jour d'aujourd'hui, AAAA-MM-JJ du fuseau du compte.
  date: string;
  aujourdHui: string;
  exercices: ExercicePlan[];
  enCours: { id: string; debutA: string; notes: string | null; series: SerieCarnet[] } | null;
}

export function useCarnet(init: InitCarnet) {
  const [etat, dispatch] = useReducer(carnet, init, (i) =>
    etatInitial(i.exercices, i.enCours ? { seanceId: i.enCours.id, debutA: i.enCours.debutA, series: i.enCours.series } : {}),
  );
  const [notes, setNotes] = useState(init.enCours?.notes ?? "");
  const { enAttente, envoyer } = useFileSeance();
  const finRepos = useCallback(() => dispatch({ type: "finRepos" }), []);
  // Un jour passé : les heures notées tombent ce jour-là, à la même heure.
  const heure = () => new Date(Date.now() - decalageJourPasseMs(init.date, init.aujourdHui)).toISOString();

  // Les saisies notées hors ligne et pas encore parties : elles priment sur la copie rendue par le serveur.
  useEffect(() => {
    void allQueued().then((file) => {
      const reprise = repriseLocale(file, init.enCours?.id ?? null, init.jourId);
      if (!reprise) return;
      if (!init.enCours) dispatch({ type: "commencer", seanceId: reprise.seanceId, debutA: reprise.debutA });
      dispatch({ type: "fusionner", series: reprise.series, retirees: reprise.retirees });
      if (reprise.notes !== null) setNotes(reprise.notes);
    });
  }, [init.enCours, init.jourId]);

  const entete = etat.seanceId && etat.debutA
    ? { id: etat.seanceId, programmeId: init.programmeId, jourId: init.jourId, debutA: etat.debutA }
    : null;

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

  return {
    etat,
    enAttente,
    notes,
    noter: setNotes,
    envoyerNotes: () => envoyerNotes(notes),
    valider,
    supprimer,
    terminer,
    finRepos,
    commencer: () => dispatch({ type: "commencer", seanceId: crypto.randomUUID(), debutA: heure() }),
    corriger: (id: string | null) => dispatch({ type: "corriger", id }),
    aller: (index: number) => dispatch({ type: "aller", index }),
    basculerVariante: (position: number) => dispatch({ type: "variante", position }),
    allongerRepos: (secondes: number) => dispatch({ type: "allongerRepos", secondes }),
  };
}

export type Carnet = ReturnType<typeof useCarnet>;
