import { BILAN } from "@/core/constants";
import { decalerJour, ecartJours, joursEntre } from "./jours";

// Tendance du poids : moyenne mobile exponentielle des pesées, α = 0,1 (Walker J., The Hacker's Diet, 1991).
// La balance bouge de ±1 kg d'un jour à l'autre avec l'eau et le sel ; la tendance, elle, suit les réserves.
// Les jours sans pesée sont interpolés en ligne droite entre les deux pesées voisines.

export interface Pesee {
  jour: string;
  kg: number;
}

export interface PointTendance {
  jour: string;
  brutKg: number | null;
  tendanceKg: number;
}

function parJour(pesees: readonly Pesee[]): Map<string, number> {
  return new Map([...pesees].sort((a, b) => a.jour.localeCompare(b.jour)).map((p) => [p.jour, p.kg]));
}

// Valeur interpolée d'un jour sans pesée, entre la pesée d'avant et celle d'après.
function interpoler(jour: string, avant: Pesee, apres: Pesee): number {
  const t = ecartJours(avant.jour, jour) / ecartJours(avant.jour, apres.jour);
  return avant.kg + t * (apres.kg - avant.kg);
}

export function tendance(pesees: readonly Pesee[], alpha: number = BILAN.EMA_ALPHA): PointTendance[] {
  const connues = parJour(pesees);
  const jours = [...connues.keys()];
  const premier = jours[0];
  const dernier = jours.at(-1);
  if (!premier || !dernier) return [];
  const points: PointTendance[] = [];
  let avant: Pesee = { jour: premier, kg: connues.get(premier) ?? 0 };
  let suivante = 1;
  let ema = avant.kg;
  for (const jour of joursEntre(premier, dernier)) {
    const brut = connues.get(jour) ?? null;
    while (jours[suivante] && (jours[suivante] ?? "") <= jour) suivante += 1;
    const prochaine = jours[suivante];
    const valeur = brut ?? (prochaine ? interpoler(jour, avant, { jour: prochaine, kg: connues.get(prochaine) ?? 0 }) : avant.kg);
    if (brut != null) avant = { jour, kg: brut };
    ema += alpha * (valeur - ema);
    points.push({ jour, brutKg: brut, tendanceKg: ema });
  }
  return points;
}

// Variation de la tendance sur n jours, jusqu'au dernier point (null si l'historique est trop court).
export function variationTendance(points: readonly PointTendance[], jours: number): number | null {
  const fin = points.at(-1);
  if (!fin) return null;
  const debut = points.find((p) => p.jour === decalerJour(fin.jour, -jours));
  return debut ? fin.tendanceKg - debut.tendanceKg : null;
}
