// Utilitaires de date cote serveur (aucune dependance lourde).

export function todayIso(timeZone = "Europe/Paris"): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Lundi (ISO) de la semaine contenant `date` — clé de semaine stable (YYYY-MM-DD).
export function weekStartIso(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const daysSinceMonday = (d.getUTCDay() + 6) % 7; // 0=lundi … 6=dimanche
  return addDaysIso(date, -daysSinceMonday);
}

export function addDaysIso(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function yearOf(date: string): number {
  return Number(date.slice(0, 4));
}

// Heure locale [0,23] dans la timezone donnée (pour le message d'accueil).
export function hourInZone(timeZone = "Europe/Paris"): number {
  const value = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  return Number(value.find((p) => p.type === "hour")?.value ?? "0");
}
