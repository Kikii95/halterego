import type { SerieCarnet } from "@/lib/training/carnet";
import { notesSchema, serieSchema, supprimerSerieSchema, terminerSchema } from "@/lib/validation/seance";
import type { QueuedWrite } from "./queue";

// Les écritures du carnet de séance dans la file hors ligne, et la reprise d'une séance à partir d'elles :
// ce qui n'est pas encore parti au serveur reste visible sur le téléphone.

export const ECRITURE_SEANCE = {
  SERIE: "/api/seance/serie",
  SUPPRIMER: "/api/seance/serie/supprimer",
  TERMINER: "/api/seance/terminer",
  NOTES: "/api/seance/notes",
} as const;

export interface RepriseLocale {
  seanceId: string;
  debutA: string;
  series: SerieCarnet[];
  retirees: string[];
  // Les dernières notes écrites hors ligne pour cette séance (null : aucune en attente).
  notes: string | null;
  // Le lieu fixé par la première série de la séance.
  maison: boolean;
}

function seanceVisee(file: readonly QueuedWrite[], seanceId: string | null, jourId: string) {
  if (seanceId) return seanceId;
  const terminees = new Set(
    file.flatMap((w) => {
      const t = w.endpoint === ECRITURE_SEANCE.TERMINER ? terminerSchema.safeParse(w.input) : null;
      return t?.success ? [t.data.seanceId] : [];
    }),
  );
  // Sans séance connue du serveur : la dernière commencée hors ligne sur cette journée et pas terminée.
  const candidates = file.flatMap((w) => {
    const s = w.endpoint === ECRITURE_SEANCE.SERIE ? serieSchema.safeParse(w.input) : null;
    return s?.success && s.data.seance.jourId === jourId && !terminees.has(s.data.seance.id) ? [s.data.seance] : [];
  });
  return candidates.at(-1)?.id ?? null;
}

export function repriseLocale(file: readonly QueuedWrite[], seanceId: string | null, jourId: string): RepriseLocale | null {
  const id = seanceVisee(file, seanceId, jourId);
  if (!id) return null;
  let debutA: string | null = null;
  const series: SerieCarnet[] = [];
  const retirees: string[] = [];
  let notes: string | null = null;
  let maison = false;
  for (const w of file) {
    if (w.endpoint === ECRITURE_SEANCE.SERIE) {
      const s = serieSchema.safeParse(w.input);
      if (!s.success || s.data.seance.id !== id) continue;
      debutA ??= s.data.seance.debutA;
      if (series.length === 0) maison = s.data.seance.maison;
      series.push(s.data.serie);
    } else if (w.endpoint === ECRITURE_SEANCE.SUPPRIMER) {
      const d = supprimerSerieSchema.safeParse(w.input);
      if (d.success) retirees.push(d.data.serieId);
    } else if (w.endpoint === ECRITURE_SEANCE.NOTES) {
      const n = notesSchema.safeParse(w.input);
      if (n.success && n.data.seanceId === id) notes = n.data.notes ?? "";
    }
  }
  if (series.length === 0 && retirees.length === 0 && notes === null) return null;
  return { seanceId: id, debutA: debutA ?? new Date().toISOString(), series, retirees, notes, maison };
}
