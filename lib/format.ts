import { TIME } from "@/core/constants";

// Formatage d'affichage (fr). Les durees sont en minutes.

export function formatDuration(minutes: number | null): string {
  if (minutes == null) return "—";
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / TIME.MINUTES_PER_HOUR);
  const m = total % TIME.MINUTES_PER_HOUR;
  return `${h} h ${m.toString().padStart(2, "0")}`;
}

export function formatDurationShort(minutes: number | null): string {
  if (minutes == null) return "—";
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / TIME.MINUTES_PER_HOUR);
  const m = total % TIME.MINUTES_PER_HOUR;
  return `${h}h${m.toString().padStart(2, "0")}`;
}

export function formatPercent(value: number | null, digits = 0): string {
  if (value == null) return "—";
  return `${value.toFixed(digits)} %`;
}

export function formatClock(hours: number | null): string {
  if (hours == null) return "—";
  const norm = ((hours % TIME.HOURS_PER_DAY) + TIME.HOURS_PER_DAY) % TIME.HOURS_PER_DAY;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * TIME.MINUTES_PER_HOUR);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

export function formatScore(value: number | null): string {
  return value == null ? "—" : Math.round(value).toString();
}

// Inverse de formatClock : "HH:MM" ou "HH:MM:SS" (colonne time PG) → heures decimales.
export function clockToHours(hm: string): number {
  const [h, m] = hm.split(":").map((p) => Number(p));
  return (h ?? 0) + (m ?? 0) / TIME.MINUTES_PER_HOUR;
}

const DATE_FMT = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

export function formatNightDate(date: string): string {
  return DATE_FMT.format(new Date(`${date}T00:00:00Z`));
}
