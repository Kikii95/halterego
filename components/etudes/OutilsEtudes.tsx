"use client";

import { useEffect, useState } from "react";

// Sections repliées en lecture : un lien d'ancre (sommaire, renvoi [n], adresse partagée) ouvre la section visée, et un
// bouton les ouvre toutes. Sans script, les sections restent des <details> que le navigateur ouvre à la main.

const SECTIONS = "details.etude";

function sectionsEtudes(): HTMLDetailsElement[] {
  return [...document.querySelectorAll<HTMLDetailsElement>(SECTIONS)];
}

function ouvrirCible(hash: string): HTMLElement | null {
  const cible = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  const section = cible?.closest<HTMLDetailsElement>(SECTIONS);
  if (section) section.open = true;
  return cible;
}

export function BoutonToutDeplier() {
  const [toutOuvert, setToutOuvert] = useState(false);

  useEffect(() => {
    const relire = () => setToutOuvert(sectionsEtudes().every((s) => s.open));
    const surClic = (e: MouseEvent) => {
      // Un clic dans le document vise toujours un élément, jamais un nœud texte.
      const lien = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (lien) ouvrirCible(lien.getAttribute("href") ?? "");
    };
    const surAncre = () => ouvrirCible(window.location.hash)?.scrollIntoView();
    surAncre();
    relire();
    document.addEventListener("toggle", relire, true);
    document.addEventListener("click", surClic);
    window.addEventListener("hashchange", surAncre);
    return () => {
      document.removeEventListener("toggle", relire, true);
      document.removeEventListener("click", surClic);
      window.removeEventListener("hashchange", surAncre);
    };
  }, []);

  const basculer = () => {
    const ouvrir = !toutOuvert;
    for (const s of sectionsEtudes()) s.open = ouvrir;
  };

  return (
    <button type="button" className="calcul__bouton sommaire__tout" onClick={basculer}>
      {toutOuvert ? "Tout replier" : "Tout déplier"}
    </button>
  );
}
