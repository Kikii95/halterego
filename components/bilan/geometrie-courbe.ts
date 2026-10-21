import type { PointTendance } from "@/lib/nutrition";

// Géométrie de la courbe de poids, dans un repère fixe que le SVG met à l'échelle sans le déformer.

export const LARGEUR = 600;
export const HAUTEUR = 240;
const MARGE = 10;
const AIR_KG = 0.3;
const PAS_KG = [0.5, 1, 2, 5];
const GRADUATIONS_MAX = 4;

export interface Graduation {
  kg: number;
  y: number;
}

export interface GeometrieCourbe {
  trace: string;
  pesees: { x: number; y: number; jour: string }[];
  derniere: { x: number; y: number };
  graduations: Graduation[];
}

export function geometrieCourbe(points: readonly PointTendance[]): GeometrieCourbe | null {
  const fin = points.at(-1);
  if (!fin) return null;
  const valeurs = points.flatMap((p) => (p.brutKg == null ? [p.tendanceKg] : [p.tendanceKg, p.brutKg]));
  const brutBas = Math.min(...valeurs) - AIR_KG;
  const brutHaut = Math.max(...valeurs) + AIR_KG;
  const pas = PAS_KG.find((p) => (brutHaut - brutBas) / p <= GRADUATIONS_MAX) ?? PAS_KG.at(-1) ?? 1;
  const bas = Math.floor(brutBas / pas) * pas;
  const haut = Math.ceil(brutHaut / pas) * pas;
  const x = (i: number) => MARGE + (points.length > 1 ? (i / (points.length - 1)) * (LARGEUR - 2 * MARGE) : (LARGEUR - 2 * MARGE) / 2);
  const y = (kg: number) => MARGE + ((haut - kg) / (haut - bas)) * (HAUTEUR - 2 * MARGE);
  const nb = Math.round((haut - bas) / pas);
  return {
    trace: points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.tendanceKg).toFixed(1)}`).join(" "),
    pesees: points.flatMap((p, i) => (p.brutKg == null ? [] : [{ x: x(i), y: y(p.brutKg), jour: p.jour }])),
    derniere: { x: x(points.length - 1), y: y(fin.tendanceKg) },
    graduations: Array.from({ length: nb + 1 }, (_, k) => ({ kg: bas + k * pas, y: y(bas + k * pas) })),
  };
}
