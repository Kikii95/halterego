"use client";

import { useCallback, useState } from "react";
import { formatChrono } from "@/components/signature/AnneauRepos";
import { Button } from "@/components/ui/button";
import { TIME } from "@/core/constants";
import type { Repos } from "@/lib/training/carnet";
import { useRepos } from "./useRepos";

// Un exercice tenu en secondes (gainage) : la minuterie compte à rebours la durée visée, vibre à zéro, et l'arrêter plus tôt
// note la durée réellement tenue.

interface MinuterieDureeProps {
  cibleS: number;
  onMesure: (secondes: number) => void;
}

export function MinuterieDuree({ cibleS, onMesure }: MinuterieDureeProps) {
  const [depart, setDepart] = useState<Repos | null>(null);
  const fin = useCallback(() => setDepart(null), []);
  const restant = useRepos(depart, fin);
  const lancer = () => setDepart({ finA: Date.now() + cibleS * TIME.MS_PER_SECOND, totalS: cibleS });
  const arreter = () => {
    if (depart) onMesure(Math.max(1, depart.totalS - restant));
    setDepart(null);
  };
  return (
    <div className="minuterie">
      <span className="libelle">Minuterie</span>
      <span className="minuterie__temps chiffre" role="timer" aria-label={`Temps restant ${formatChrono(depart ? restant : cibleS)}`}>
        {formatChrono(depart ? restant : cibleS)}
      </span>
      <Button variant="outline" size="lg" className="minuterie__action" onClick={depart ? arreter : lancer} disabled={cibleS <= 0}>
        {depart ? "Arrêter" : "Lancer le chrono"}
      </Button>
    </div>
  );
}
