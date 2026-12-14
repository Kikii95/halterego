import { HAUTEUR, LARGEUR } from "@/components/bilan/geometrie-courbe";
import { ecartJours } from "@/lib/nutrition";
import type { PointProgression } from "@/lib/training";
import { echelleNette } from "./echelle-nette";

// Géométrie de la courbe de progression d'un exercice, dans le même repère fixe que la courbe du bilan.

const MARGE = 10;

// La mesure d'une séance : la meilleure force estimée, ou la tenue la plus longue pour un exercice en secondes.
export const mesureDe = (p: Pick<PointProgression, "e1rmKg" | "dureeMaxS">): number | null => p.e1rmKg ?? p.dureeMaxS;

export interface PointTrace {
  x: number;
  y: number;
  jour: string;
  valeur: number;
  record: boolean;
}

export interface GeometrieProgression {
  trace: string;
  points: PointTrace[];
  graduations: { valeur: number; y: number }[];
  premierJour: string;
  dernierJour: string;
}

// `points` arrive la plus récente d'abord, comme le service ; la courbe va de la plus ancienne à la plus récente.
export function geometrieProgression(points: readonly PointProgression[]): GeometrieProgression | null {
  const mesures = [...points].reverse().flatMap((p) => {
    const valeur = mesureDe(p);
    return valeur == null ? [] : [{ jour: p.jour, valeur, record: p.record }];
  });
  const premier = mesures[0];
  const dernier = mesures.at(-1);
  if (!premier || !dernier) return null;
  const echelle = echelleNette(Math.min(...mesures.map((m) => m.valeur)), Math.max(...mesures.map((m) => m.valeur)));
  const duree = ecartJours(premier.jour, dernier.jour);
  const largeur = LARGEUR - 2 * MARGE;
  const x = (jour: string) => MARGE + (duree > 0 ? (ecartJours(premier.jour, jour) / duree) * largeur : largeur / 2);
  const y = (valeur: number) => MARGE + ((echelle.haut - valeur) / (echelle.haut - echelle.bas)) * (HAUTEUR - 2 * MARGE);
  const trace = mesures.map((m, i) => `${i ? "L" : "M"}${x(m.jour).toFixed(1)} ${y(m.valeur).toFixed(1)}`).join(" ");
  return {
    trace,
    points: mesures.map((m) => ({ x: x(m.jour), y: y(m.valeur), ...m })),
    graduations: echelle.graduations.map((valeur) => ({ valeur, y: y(valeur) })),
    premierJour: premier.jour,
    dernierJour: dernier.jour,
  };
}
