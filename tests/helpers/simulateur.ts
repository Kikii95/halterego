import { decalerJour } from "@/lib/nutrition/jours";
import type { Pesee } from "@/lib/nutrition/tendance";

// Simulateur du critère de fin de P5 : des semaines de vie fictive, avec une dépense vraie connue.
// Le poids suit le bilan énergétique (7 700 kcal/kg), plus l'eau et le sel du jour ; des repas sont oubliés,
// des pesées sautées. Le moteur doit retrouver la dépense sans la connaître.

export interface Scenario {
  graine: number;
  jours: number;
  debut: string;
  depenseVraie: number;
  apportMoyen: number;
  // Écart type de l'apport d'un jour à l'autre, et amplitude de l'eau sur la balance (± kg).
  apportBruit: number;
  eauKg: number;
  partPeseesSautees: number;
  partJoursOublies: number;
  partJoursIncomplets: number;
}

export const SCENARIO_TYPE: Omit<Scenario, "graine"> = {
  jours: 56,
  debut: "2026-08-02",
  depenseVraie: 2700,
  apportMoyen: 3000,
  apportBruit: 350,
  eauKg: 0.6,
  partPeseesSautees: 0.15,
  partJoursOublies: 0.12,
  partJoursIncomplets: 0.06,
};

// Générateur de Park-Miller : mêmes tirages à chaque passage.
function hasard(graine: number): () => number {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export interface Vie {
  pesees: Pesee[];
  apports: Map<string, number>;
  dernierJour: string;
}

export function simuler(sc: Scenario): Vie {
  const r = hasard(sc.graine);
  const normal = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const pesees: Pesee[] = [];
  const apports = new Map<string, number>();
  let reserves = 75;
  for (let i = 0; i < sc.jours; i += 1) {
    const jour = decalerJour(sc.debut, i);
    const eau = (r() - 0.5) * 2 * sc.eauKg + (i % 7 === 1 ? sc.eauKg / 2 : 0);
    if (r() >= sc.partPeseesSautees) pesees.push({ jour, kg: Math.round((reserves + eau) * 10) / 10 });
    const mange = sc.apportMoyen + normal() * sc.apportBruit;
    const tirage = r();
    if (tirage >= sc.partJoursOublies + sc.partJoursIncomplets) apports.set(jour, Math.round(mange));
    else if (tirage >= sc.partJoursOublies) apports.set(jour, Math.round(mange * 0.3));
    reserves += (mange - sc.depenseVraie) / 7700;
  }
  return { pesees, apports, dernierJour: decalerJour(sc.debut, sc.jours - 1) };
}
