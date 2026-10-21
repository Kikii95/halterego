"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import { OFFLINE } from "@/lib/offline/constants";
import { ECRITURE_SEANCE, repriseLocale } from "@/lib/offline/seance";
import { allQueued, enqueueWrite } from "@/lib/offline/queue";
import { flushQueue, requestBackgroundSync } from "@/lib/offline/sync";
import { carnet, etatInitial, seriesDe, type SerieCarnet } from "@/lib/training/carnet";
import type { ExercicePlan } from "@/lib/training";

// Le carnet côté téléphone : l'état vit ici, chaque geste part dans la file hors ligne puis vers le serveur.
// Réseau ou pas, l'écran répond aussitôt ; la file rejoue dans l'ordre dès que le réseau revient.

export interface InitCarnet {
  programmeId: string;
  jourId: string;
  exercices: ExercicePlan[];
  enCours: { id: string; debutA: string; series: SerieCarnet[] } | null;
}

function useFile() {
  const [enAttente, setEnAttente] = useState(0);
  const compter = useCallback(async () => setEnAttente((await allQueued().catch(() => [])).length), []);
  const envoyer = useCallback(
    async (endpoint: string, input: unknown) => {
      await enqueueWrite(endpoint, input);
      await compter();
      void requestBackgroundSync();
      await flushQueue().catch(() => 0);
    },
    [compter],
  );
  useEffect(() => {
    void allQueued()
      .then((file) => setEnAttente(file.length))
      .catch(() => {});
    window.addEventListener(OFFLINE.EVENT_VIDAGE, compter);
    return () => window.removeEventListener(OFFLINE.EVENT_VIDAGE, compter);
  }, [compter]);
  return { enAttente, envoyer };
}

export function useCarnet(init: InitCarnet) {
  const [etat, dispatch] = useReducer(carnet, init, (i) =>
    etatInitial(i.exercices, i.enCours ? { seanceId: i.enCours.id, debutA: i.enCours.debutA, series: i.enCours.series } : {}),
  );
  const { enAttente, envoyer } = useFile();
  const finRepos = useCallback(() => dispatch({ type: "finRepos" }), []);

  // Les séries notées hors ligne et pas encore parties : elles priment sur la copie rendue par le serveur.
  useEffect(() => {
    void allQueued().then((file) => {
      const reprise = repriseLocale(file, init.enCours?.id ?? null, init.jourId);
      if (!reprise) return;
      if (!init.enCours) dispatch({ type: "commencer", seanceId: reprise.seanceId, debutA: reprise.debutA });
      dispatch({ type: "fusionner", series: reprise.series, retirees: reprise.retirees });
    });
  }, [init.enCours, init.jourId]);

  const entete = etat.seanceId && etat.debutA
    ? { id: etat.seanceId, programmeId: init.programmeId, jourId: init.jourId, debutA: etat.debutA }
    : null;

  const valider = (chargeKg: number, reps: number) => {
    const ex = etat.exercices[etat.courant];
    if (!ex || !entete) return;
    const corrigee = etat.series.find((s) => s.id === etat.edition);
    const serie: SerieCarnet = corrigee
      ? { ...corrigee, chargeKg, reps }
      : {
          id: crypto.randomUUID(),
          exerciceId: ex.exerciceId,
          position: ex.position,
          numero: seriesDe(etat, ex.position).length + 1,
          chargeKg,
          reps,
          faiteA: new Date().toISOString(),
        };
    dispatch({ type: "valider", serie, maintenant: Date.now() });
    void envoyer(ECRITURE_SEANCE.SERIE, { seance: entete, serie });
  };

  return {
    etat,
    enAttente,
    valider,
    commencer: () => dispatch({ type: "commencer", seanceId: crypto.randomUUID(), debutA: new Date().toISOString() }),
    corriger: (id: string | null) => dispatch({ type: "corriger", id }),
    supprimer: (id: string) => {
      dispatch({ type: "supprimer", id });
      void envoyer(ECRITURE_SEANCE.SUPPRIMER, { serieId: id });
    },
    aller: (index: number) => dispatch({ type: "aller", index }),
    allongerRepos: (secondes: number) => dispatch({ type: "allongerRepos", secondes }),
    finRepos,
    terminer: () => {
      if (!etat.seanceId) return;
      dispatch({ type: "terminer" });
      if (etat.series.length > 0) void envoyer(ECRITURE_SEANCE.TERMINER, { seanceId: etat.seanceId, finA: new Date().toISOString() });
    },
  };
}

export type Carnet = ReturnType<typeof useCarnet>;
