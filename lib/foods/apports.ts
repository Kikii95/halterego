import { NUTRITION } from "@/core/constants";
import type { Etape } from "@/lib/nutrition";
import { nombre } from "@/lib/nutrition/format";
import { REPAS } from "./repas";
import type { LigneJournal, Nutriments, Repas } from "./types";

// Ce qu'apporte une quantité, ce qu'apporte la journée, et ce qu'il reste : une règle de trois, puis des sommes.

export const ZERO: Nutriments = { kcal: 0, proteines: 0, glucides: 0, lipides: 0 };

export function apportsDe(pour100: Nutriments, quantiteG: number): Nutriments {
  const f = quantiteG / NUTRITION.POURCENT;
  return { kcal: pour100.kcal * f, proteines: pour100.proteines * f, glucides: pour100.glucides * f, lipides: pour100.lipides * f };
}

export function somme(liste: readonly Nutriments[]): Nutriments {
  return liste.reduce(
    (t, n) => ({ kcal: t.kcal + n.kcal, proteines: t.proteines + n.proteines, glucides: t.glucides + n.glucides, lipides: t.lipides + n.lipides }),
    ZERO,
  );
}

// Affichage : kcal et grammes entiers (la précision des tables ne justifie pas plus).
export function arrondi(n: Nutriments): Nutriments {
  return { kcal: Math.round(n.kcal), proteines: Math.round(n.proteines), glucides: Math.round(n.glucides), lipides: Math.round(n.lipides) };
}

export function apportsLigne(l: Pick<LigneJournal, "pour100" | "quantiteG">): Nutriments {
  return apportsDe(l.pour100, l.quantiteG);
}

export function totalJour(lignes: readonly LigneJournal[]): Nutriments {
  return somme(lignes.map(apportsLigne));
}

export function parRepas(lignes: readonly LigneJournal[]): Record<Repas, LigneJournal[]> {
  const groupes = Object.fromEntries(REPAS.map((r) => [r, [] as LigneJournal[]])) as Record<Repas, LigneJournal[]>;
  for (const l of lignes) groupes[l.repas].push(l);
  return groupes;
}

export interface Reste {
  kcal: number;
  depasse: boolean;
  etapes: Etape[];
}

// Le chiffre de l'écran Aujourd'hui, avec son calcul déplié : la cible du profil moins le journal.
export function resteDuJour(cibleKcal: number, mange: Nutriments, nbLignes: number): Reste {
  const kcal = Math.round(cibleKcal - mange.kcal);
  return {
    kcal,
    depasse: kcal < 0,
    etapes: [
      { nom: "Cible du jour", formule: "calculée depuis ton profil (voir Profil)", resultat: `${nombre(cibleKcal)} kcal` },
      {
        nom: "Mangé",
        formule: nbLignes > 0 ? `somme de ${nbLignes} ligne${nbLignes > 1 ? "s" : ""} : quantité ÷ 100 × kcal pour 100 g` : "rien de noté",
        resultat: `${nombre(Math.round(mange.kcal))} kcal`,
      },
      { nom: kcal < 0 ? "Dépassement" : "Restant", formule: `${nombre(cibleKcal)} − ${nombre(Math.round(mange.kcal))}`, resultat: `${nombre(Math.abs(kcal))} kcal` },
    ],
  };
}
