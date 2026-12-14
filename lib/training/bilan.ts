import { TIME } from "@/core/constants";
import { exercice } from "./catalogue";
import { estRecord, meilleureE1rm } from "./e1rm";
import type { SerieNotee, Unite } from "./types";

// Le bilan d'une séance : durée, séries, charge totale soulevée et records d'e1RM battus.

export interface SerieBilan extends SerieNotee {
  exerciceId: string;
  position: number;
  faiteA: string;
}

export interface LigneBilan {
  exerciceId: string;
  nom: string;
  series: SerieBilan[];
  meilleureE1rm: number;
  record: boolean;
  unite: Unite;
  aCocher: boolean;
  superset: "A" | "B" | null;
}

// Ce que l'écran doit savoir d'une ligne : son nom, son unité, si c'est une case à cocher, son rôle dans un superset.
export interface DescriptionLigne {
  nom: string;
  unite: Unite;
  aCocher: boolean;
  superset: "A" | "B" | null;
}

export interface Bilan {
  dureeMin: number;
  nbSeries: number;
  tonnageKg: number;
  lignes: LigneBilan[];
  records: number;
}

// Fin connue, sinon la dernière série notée (séance jamais terminée).
export function dureeMin(debutA: string, finA: string | null, series: readonly SerieBilan[]): number {
  const fin = finA ?? series.reduce<string | null>((max, s) => (max == null || s.faiteA > max ? s.faiteA : max), null);
  if (!fin) return 0;
  return Math.max(0, Math.round((Date.parse(fin) - Date.parse(debutA)) / TIME.MS_PER_MINUTE));
}

export function bilanSeance(
  debutA: string,
  finA: string | null,
  series: readonly SerieBilan[],
  recordsPasses: ReadonlyMap<string, number>,
): Bilan {
  const parPosition = new Map<number, SerieBilan[]>();
  for (const s of series) parPosition.set(s.position, [...(parPosition.get(s.position) ?? []), s]);
  const lignes = [...parPosition.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, groupe]): LigneBilan => {
      const id = groupe[0]?.exerciceId ?? "";
      const passe = recordsPasses.get(id) ?? null;
      return {
        exerciceId: id,
        nom: exercice(id)?.nom ?? id,
        series: [...groupe].sort((a, b) => a.faiteA.localeCompare(b.faiteA)),
        meilleureE1rm: meilleureE1rm(groupe),
        record: groupe.some((s) => estRecord(s, passe)),
        unite: "reps",
        aCocher: false,
        superset: null,
      };
    });
  return {
    dureeMin: dureeMin(debutA, finA, series),
    nbSeries: series.length,
    tonnageKg: series.reduce((total, s) => total + s.chargeKg * s.reps, 0),
    lignes,
    records: lignes.filter((l) => l.record).length,
  };
}

// Les lignes décrites par ce que l'on sait des exercices (catalogue du compte, plan du jour) : une case à cocher ou une
// durée n'a ni répétitions à comparer ni record.
export function decrireBilan(bilan: Bilan, descriptions: ReadonlyMap<string, DescriptionLigne>): Bilan {
  const lignes = bilan.lignes.map((l) => {
    const d = descriptions.get(l.exerciceId);
    if (!d) return l;
    return { ...l, ...d, record: d.aCocher || d.unite === "s" ? false : l.record };
  });
  return { ...bilan, lignes, records: lignes.filter((l) => l.record).length };
}
