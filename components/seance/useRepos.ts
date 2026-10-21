"use client";

import { useEffect, useState } from "react";
import { ENTRAINEMENT, TIME } from "@/core/constants";
import type { Repos } from "@/lib/training/carnet";

const TIC_MS = 250;

// Le temps de repos restant, recalculé depuis l'heure de fin (juste même si l'écran s'est mis en veille).
// À zéro : une vibration courte (HANDOFF « Séance — repos »), puis le repos se ferme.
export function useRepos(repos: Repos | null, onFin: () => void): number {
  const [maintenant, setMaintenant] = useState(() => Date.now());

  useEffect(() => {
    if (!repos) return;
    const id = window.setInterval(() => setMaintenant(Date.now()), TIC_MS);
    return () => window.clearInterval(id);
  }, [repos]);

  // Borné au total : avant le premier tic, `maintenant` peut dater d'avant le début du repos.
  const restant = repos ? Math.min(repos.totalS, Math.max(0, Math.ceil((repos.finA - maintenant) / TIME.MS_PER_SECOND))) : 0;

  useEffect(() => {
    if (!repos || restant > 0) return;
    navigator.vibrate?.(ENTRAINEMENT.VIBRATION_FIN_REPOS_MS);
    onFin();
  }, [repos, restant, onFin]);

  return restant;
}
