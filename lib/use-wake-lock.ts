"use client";

import { useEffect, useRef } from "react";

// Maintient l'ecran allume pendant un rituel (Screen Wake Lock API). Reacquiert au retour
// de visibilite (le verrou saute quand l'onglet passe en arriere-plan). No-op si non supporte
// ou refuse (batterie faible). Aucun etat rendu.
export function useWakeLock(active: boolean): void {
  const sentinel = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let cancelled = false;

    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void lock.release();
          return;
        }
        sentinel.current = lock;
      } catch {
        // refuse / non supporte → no-op
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible" && !cancelled && !sentinel.current) void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel.current?.release();
      sentinel.current = null;
    };
  }, [active]);
}
