"use client";

import { useEffect } from "react";

// Pose la position du pointeur sur la surface survolée (variables --px/--py) pour la lueur qui le suit (DA § 6).
export function SuiviPointeur() {
  useEffect(() => {
    const suivre = (e: PointerEvent) => {
      const cible = (e.target as Element | null)?.closest<HTMLElement>("[data-lueur]");
      if (!cible) return;
      const r = cible.getBoundingClientRect();
      cible.style.setProperty("--px", `${e.clientX - r.left}px`);
      cible.style.setProperty("--py", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", suivre, { passive: true });
    return () => window.removeEventListener("pointermove", suivre);
  }, []);
  return null;
}
