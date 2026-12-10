import { APP, IMPORT_CARNET_CONVERSION } from "@/core/constants";

// Instants à l'heure de Paris, sans dépendance de date.

const { MS_PAR_S } = IMPORT_CARNET_CONVERSION;
const DEUX_CHIFFRES = 2;

function decalageMs(instantMs: number): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP.DEFAULT_TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instantMs));
  const lire = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const local = Date.UTC(
    lire("year"),
    lire("month") - 1,
    lire("day"),
    lire("hour"),
    lire("minute"),
    lire("second"),
  );
  return local - Math.floor(instantMs / MS_PAR_S) * MS_PAR_S;
}

// `jour` « AAAA-MM-JJ », `heure` entière (0 à 23) : l'instant correspondant à Paris.
export function instantParis(jour: string, heure: number): Date {
  const devine = Date.parse(`${jour}T${String(heure).padStart(DEUX_CHIFFRES, "0")}:00:00Z`);
  return new Date(devine - decalageMs(devine));
}

export function dateOuNull(ms: number | null): Date | null {
  return ms === null ? null : new Date(ms);
}
