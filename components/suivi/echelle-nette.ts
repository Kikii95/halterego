import { SUIVI_ECRAN } from "@/core/constants";

// Une échelle à pas ronds (1, 2, 5 × une puissance de dix) qui enveloppe les valeurs avec un peu d'air, en au plus
// quelques graduations : un graphique se lit sur ses repères, pas sur des valeurs en virgule.

export interface EchelleNette {
  bas: number;
  haut: number;
  pas: number;
  graduations: number[];
}

function pasRond(ecart: number): number {
  const brut = ecart / SUIVI_ECRAN.GRADUATIONS_MAX;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  return (SUIVI_ECRAN.PAS_RONDS.map((p) => p * puissance).find((p) => p >= brut) ?? 10 * puissance);
}

export function echelleNette(min: number, max: number): EchelleNette {
  const air = Math.max((max - min) * SUIVI_ECRAN.AIR_RELATIF, Math.abs(max) * SUIVI_ECRAN.AIR_RELATIF, 1);
  const pas = pasRond(max - min + 2 * air);
  const bas = Math.max(0, Math.floor((min - air) / pas) * pas);
  const haut = Math.ceil((max + air) / pas) * pas;
  const nb = Math.round((haut - bas) / pas);
  return { bas, haut, pas, graduations: Array.from({ length: nb + 1 }, (_, k) => bas + k * pas) };
}
