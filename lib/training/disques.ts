import { MATERIEL } from "@/core/constants";

// Disques à enfiler de chaque côté pour atteindre une charge, du plus lourd au plus léger (glouton : exact pour la
// série IPF 25/20/15/10/5/2,5/1,25 dont chaque disque divise le pas suivant ou s'y combine). Calculs en centièmes de kg
// pour éviter les erreurs de virgule flottante.

export interface Chargement {
  parCote: number[];
  chargeObtenue: number;
  exacte: boolean;
}

const CENTIEMES = 100;

export function disquesParCote(
  charge: number,
  barre: number = MATERIEL.BARRE_KG,
  disques: readonly number[] = MATERIEL.DISQUES_KG,
): Chargement {
  let reste = Math.max(0, Math.round(((charge - barre) / 2) * CENTIEMES));
  const parCote: number[] = [];
  for (const kg of disques) {
    const pas = Math.round(kg * CENTIEMES);
    while (reste >= pas) {
      parCote.push(kg);
      reste -= pas;
    }
  }
  const chargeObtenue = barre + 2 * parCote.reduce((total, kg) => total + kg, 0);
  return { parCote, chargeObtenue, exacte: reste === 0 && charge >= barre };
}
