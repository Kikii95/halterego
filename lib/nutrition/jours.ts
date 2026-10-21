import { TIME } from "@/core/constants";

// Calendrier pur sur des jours AAAA-MM-JJ (aucun fuseau : un jour du journal n'est pas un instant).

const MS_PAR_JOUR = TIME.HOURS_PER_DAY * TIME.MS_PER_MINUTE * TIME.MINUTES_PER_HOUR;
const midi = (jour: string) => new Date(`${jour}T12:00:00Z`);

export function decalerJour(jour: string, n: number): string {
  const d = midi(jour);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Nombre de jours de a à b (positif si b est après a).
export function ecartJours(a: string, b: string): number {
  return Math.round((midi(b).getTime() - midi(a).getTime()) / MS_PAR_JOUR);
}

// 0 = dimanche … 6 = samedi.
export function jourDeLaSemaine(jour: string): number {
  return midi(jour).getUTCDay();
}

// Le dernier jour donné de la semaine à cette date ou avant (le dimanche du bilan, par exemple).
export function dernierJourSemaine(jour: string, jourSemaine: number): string {
  const recul = (jourDeLaSemaine(jour) - jourSemaine + TIME.DAYS_PER_WEEK) % TIME.DAYS_PER_WEEK;
  return decalerJour(jour, -recul);
}

// Tous les jours de du à au inclus.
export function joursEntre(du: string, au: string): string[] {
  const n = ecartJours(du, au);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => decalerJour(du, i));
}

// Dates courtes affichées (« 18 oct. », « dim. 18 oct. »).
export const jourCourt = (jour: string) => midi(jour).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
export const jourLong = (jour: string) =>
  midi(jour).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
