import { z } from "zod";
import { SAISIE_SEANCE } from "@/core/constants";
import { exerciceConnu } from "@/lib/training/catalogue";
import { programme } from "@/lib/training/programmes";

// Écritures du carnet de séance, rejouées depuis la file hors ligne : tout est revérifié côté serveur.

const instant = z.iso.datetime({ offset: true, message: "Date invalide" });

export const seanceEnteteSchema = z
  .object({
    id: z.uuid(),
    programmeId: z.string().refine((id) => !!programme(id), "Programme inconnu"),
    jourId: z.string().min(1),
    debutA: instant,
  })
  .refine((s) => !!programme(s.programmeId)?.jours.some((j) => j.id === s.jourId), "Journée inconnue");

export const serieSchema = z.object({
  seance: seanceEnteteSchema,
  serie: z.object({
    id: z.uuid(),
    exerciceId: z.string().refine(exerciceConnu, "Exercice inconnu"),
    position: z.number().int().min(0).max(SAISIE_SEANCE.POSITION_MAX),
    numero: z.number().int().min(1).max(SAISIE_SEANCE.SERIES_MAX),
    chargeKg: z.number().min(0).max(SAISIE_SEANCE.CHARGE_MAX_KG),
    reps: z.number().int().min(0).max(SAISIE_SEANCE.REPS_MAX),
    faiteA: instant,
  }),
});

export const terminerSchema = z.object({ seanceId: z.uuid(), finA: instant });

export const supprimerSerieSchema = z.object({ serieId: z.uuid() });

export const choixProgrammeSchema = z.object({
  programmeId: z.string().refine((id) => !!programme(id), "Programme inconnu"),
});

export type SerieSaisie = z.infer<typeof serieSchema>;
export type TerminerSaisie = z.infer<typeof terminerSchema>;
