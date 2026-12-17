"use client";

import { useCallback, useReducer, useState } from "react";
import { carnet, etatInitial, type SerieCarnet } from "@/lib/training/carnet";
import { decalageJourPasseMs, type ExercicePlan } from "@/lib/training";
import { listeDuLieu } from "./lieu";
import { useEnvoisCarnet } from "./useEnvoisCarnet";
import { useFileSeance } from "./useFileSeance";
import { useRepriseLocale } from "./useRepriseLocale";

// Le carnet côté téléphone : l'état vit ici, chaque geste part dans la file hors ligne puis vers le serveur.
// Réseau ou pas, l'écran répond aussitôt ; la file rejoue dans l'ordre dès que le réseau revient.

export interface InitCarnet {
  programmeId: string;
  jourId: string;
  // Le jour de la séance (aujourd'hui, ou un jour passé choisi) et le jour d'aujourd'hui, AAAA-MM-JJ du fuseau du compte.
  date: string;
  aujourdHui: string;
  exercices: ExercicePlan[];
  dureeMin: number;
  // Le lieu de la séance reprise, et la version maison de la journée (null : la journée n'en a pas).
  maison: boolean;
  exercicesMaison: ExercicePlan[] | null;
  dureeMinMaison: number | null;
  enCours: { id: string; debutA: string; notes: string | null; series: SerieCarnet[] } | null;
}

export function useCarnet(init: InitCarnet) {
  const [maison, setMaison] = useState(init.maison);
  const [etat, dispatch] = useReducer(carnet, init, (i) =>
    etatInitial(listeDuLieu(i, i.maison).exercices, i.enCours ? { seanceId: i.enCours.id, debutA: i.enCours.debutA, series: i.enCours.series } : {}),
  );
  const [notes, setNotes] = useState(init.enCours?.notes ?? "");
  const { enAttente, envoyer } = useFileSeance();
  const finRepos = useCallback(() => dispatch({ type: "finRepos" }), []);
  // Un jour passé : les heures notées tombent ce jour-là, à la même heure.
  const heure = () => new Date(Date.now() - decalageJourPasseMs(init.date, init.aujourdHui)).toISOString();

  const choisirLieu = useCallback((valeur: boolean) => {
    setMaison(valeur);
    dispatch({ type: "lieu", exercices: listeDuLieu(init, valeur).exercices });
  }, [init]);

  useRepriseLocale(init, { dispatch, noter: setNotes, choisirLieu });

  const entete = etat.seanceId && etat.debutA
    ? { id: etat.seanceId, programmeId: init.programmeId, jourId: init.jourId, debutA: etat.debutA, maison }
    : null;
  const envois = useEnvoisCarnet(etat, notes, { entete, heure }, { dispatch, envoyer });

  return {
    etat,
    enAttente,
    notes,
    maison,
    choisirLieu,
    liste: listeDuLieu(init, maison),
    noter: setNotes,
    ...envois,
    finRepos,
    commencer: () => dispatch({ type: "commencer", seanceId: crypto.randomUUID(), debutA: heure() }),
    corriger: (id: string | null) => dispatch({ type: "corriger", id }),
    aller: (index: number) => dispatch({ type: "aller", index }),
    basculerVariante: (position: number) => dispatch({ type: "variante", position }),
    allongerRepos: (secondes: number) => dispatch({ type: "allongerRepos", secondes }),
  };
}

export type Carnet = ReturnType<typeof useCarnet>;
