import { z } from "zod";
import { PROGRAMME_PERSO, SAISIE_SEANCE } from "@/core/constants";

// Écritures du carnet de séance, rejouées depuis la file hors ligne. Ces schémas ne vérifient que la forme :
// l'existence du programme, de la journée et de l'exercice se vérifie dans le service, contre le catalogue du compte.

const instant = z.iso.datetime({ offset: true, message: "Date invalide" });
const identifiant = z.string().min(1).max(PROGRAMME_PERSO.ID_MAX);

export const seanceEnteteSchema = z.object({
  id: z.uuid(),
  programmeId: identifiant,
  jourId: identifiant,
  debutA: instant,
  maison: z.boolean().default(false),
});

const serieDetailSchema = z.object({
  id: z.uuid(),
  exerciceId: identifiant,
  position: z.number().int().min(0).max(SAISIE_SEANCE.POSITION_MAX),
  numero: z.number().int().min(1).max(SAISIE_SEANCE.SERIES_MAX),
  chargeKg: z.number().min(0).max(SAISIE_SEANCE.CHARGE_MAX_KG),
  reps: z.number().int().min(0).max(SAISIE_SEANCE.DUREE_MAX_S),
  faiteA: instant,
});

export const serieSchema = z.object({ seance: seanceEnteteSchema, serie: serieDetailSchema });

// Série d'une séance déjà en base (détail d'une séance passée) : l'heure de la série n'est pas rejouée, le serveur la garde.
export const serieModifieeSchema = z.object({
  seanceId: z.uuid(),
  serie: serieDetailSchema.omit({ faiteA: true }),
});

export const terminerSchema = z.object({ seanceId: z.uuid(), finA: instant });

export const supprimerSerieSchema = z.object({ serieId: z.uuid() });

// Autre journée que celle du planning (`jourId`), ou jour passé (`date`, AAAA-MM-JJ du fuseau du compte).
export const choixJourSchema = z.object({
  jourId: identifiant.optional(),
  date: z.iso.date("Date invalide").optional(),
});

export const choixProgrammeSchema = z.object({ programmeId: identifiant });

// Notes libres : vides ou `null` = effacées.
export const notesSchema = z.object({
  seanceId: z.uuid(),
  notes: z.string().trim().max(SAISIE_SEANCE.NOTES_MAX_CARACTERES, "Notes trop longues").nullable(),
});

export const supprimerSeanceSchema = z.object({ seanceId: z.uuid() });

// Le paquet rendu par la suppression et renvoyé tel quel pour annuler : la séance et ses séries, identifiants compris.
// Le compte n'en fait pas partie : il vient toujours de la session.
export const paquetSeanceSchema = z
  .object({
    seance: z.object({
      id: z.uuid(),
      programmeId: identifiant,
      jourId: identifiant,
      debutA: instant,
      finA: instant.nullable(),
      notes: z.string().max(SAISIE_SEANCE.NOTES_MAX_CARACTERES).nullable(),
      maison: z.boolean().default(false),
      createdAt: instant,
    }),
    series: z
      .array(serieDetailSchema.extend({ seanceId: z.uuid(), updatedAt: instant }))
      .max(SAISIE_SEANCE.PAQUET_SERIES_MAX),
  })
  .refine((p) => p.series.every((s) => s.seanceId === p.seance.id), "Une série n'appartient pas à la séance");

export type SerieSaisie = z.infer<typeof serieSchema>;
export type SerieModifieeSaisie = z.infer<typeof serieModifieeSchema>;
export type TerminerSaisie = z.infer<typeof terminerSchema>;
export type PaquetSeance = z.infer<typeof paquetSeanceSchema>;
