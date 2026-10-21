import { JOURNAL, TIME } from "@/core/constants";
import type { Repas } from "./types";

export const REPAS = ["matin", "midi", "collation", "soir"] as const;

export const LIBELLE_REPAS: Record<Repas, string> = { matin: "Matin", midi: "Midi", collation: "Collation", soir: "Soir" };

// Le repas proposé selon l'heure locale : on note en général ce qu'on vient de manger.
export function repasDeLHeure(minutes: number): Repas {
  const fin = JOURNAL.FIN_REPAS_MIN;
  if (minutes < fin.matin) return "matin";
  if (minutes < fin.midi) return "midi";
  if (minutes < fin.collation) return "collation";
  return "soir";
}

export function minutesLocales(timezone: string, maintenant: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(maintenant);
  const lire = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return lire("hour") * TIME.MINUTES_PER_HOUR + lire("minute");
}

export { decalerJour } from "@/lib/nutrition/jours";
