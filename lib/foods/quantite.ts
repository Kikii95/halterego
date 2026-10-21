import { JOURNAL } from "@/core/constants";

// La quantité proposée : la dernière que tu as notée pour cet aliment, sinon sa portion, sinon 100 g.
export function quantiteParDefaut(portionG: number | null, derniere: number | null): number {
  return derniere ?? portionG ?? JOURNAL.QUANTITE_DEFAUT_G;
}

export function quantitesRapides(portionG: number | null): number[] {
  const base: number[] = [...JOURNAL.QUANTITES_RAPIDES_G];
  if (portionG != null && !base.includes(portionG)) base.unshift(portionG);
  return base;
}

export function borneQuantite(q: number): number {
  return Math.min(JOURNAL.QUANTITE_MAX_G, Math.max(0, Math.round(q)));
}
