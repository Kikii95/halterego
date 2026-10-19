"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

// Hook lint-safe (useSyncExternalStore, pas de setState-in-effect) : true si l'OS
// demande de réduire les animations. Sert à couper les animations JS (graphiques,
// count-up) que le reset CSS global ne neutralise pas.
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === "undefined") return () => {};
      const mql = window.matchMedia(QUERY);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
