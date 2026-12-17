"use client";

import { useEffect, type Dispatch } from "react";
import { allQueued } from "@/lib/offline/queue";
import { repriseLocale } from "@/lib/offline/seance";
import type { ActionCarnet } from "@/lib/training/carnet";
import type { InitCarnet } from "./useCarnet";

// Les saisies notées hors ligne et pas encore parties : elles priment sur la copie rendue par le serveur.
export function useRepriseLocale(init: InitCarnet, gestes: { dispatch: Dispatch<ActionCarnet>; noter: (notes: string) => void; choisirLieu: (maison: boolean) => void }) {
  const { dispatch, noter, choisirLieu } = gestes;
  const { enCours, jourId } = init;
  useEffect(() => {
    let actif = true;
    const reprendre = async () => {
      try {
        const reprise = repriseLocale(await allQueued(), enCours?.id ?? null, jourId);
        if (!actif || !reprise) return;
        if (!enCours) {
          choisirLieu(reprise.maison);
          dispatch({ type: "commencer", seanceId: reprise.seanceId, debutA: reprise.debutA });
        }
        dispatch({ type: "fusionner", series: reprise.series, retirees: reprise.retirees });
        if (reprise.notes !== null) noter(reprise.notes);
      } catch {
        // File illisible : l'écran garde la copie du serveur.
      }
    };
    void reprendre();
    return () => {
      actif = false;
    };
  }, [enCours, jourId, dispatch, noter, choisirLieu]);
}
