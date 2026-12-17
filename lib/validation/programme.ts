import { z } from "zod";
import { ENTRAINEMENT, PLANNING, PROGRAMME_PERSO, SAISIE_SEANCE } from "@/core/constants";
import { LIBELLE_MUSCLE } from "@/lib/training/catalogue";
import type { Materiel, Muscle } from "@/lib/training/types";

// Écriture d'un programme et d'exercices personnels (import du carnet, connecteur) : la forme seule est vérifiée ici.
// L'existence des exercices cités se vérifie dans le service, contre le catalogue du compte.

const MUSCLES = Object.keys(LIBELLE_MUSCLE) as [Muscle, ...Muscle[]];
const MATERIELS = Object.keys(ENTRAINEMENT.INCREMENT_KG) as [Materiel, ...Materiel[]];
const PREFIXES = [PROGRAMME_PERSO.PREFIXE_PERSO, PROGRAMME_PERSO.PREFIXE_CARNET];
const FORME_ID = /^[a-z0-9][a-z0-9_-]*$/;

const texte = (max: number) => z.string().trim().min(1).max(max);
const texteFacultatif = (max: number) => z.string().trim().max(max).nullish();

// Un identifiant du code ne porte jamais ces préfixes : un identifiant personnel ne peut donc pas le masquer.
export const identifiantPersoSchema = z
  .string()
  .max(PROGRAMME_PERSO.ID_MAX, "Identifiant trop long")
  .refine((id) => PREFIXES.some((p) => id.startsWith(p) && id.length > p.length), "Identifiant personnel attendu (perso-… ou carnet-…)")
  .refine((id) => FORME_ID.test(id), "Identifiant : minuscules, chiffres, tirets");

const jourIdSchema = z.string().regex(FORME_ID, "Identifiant de journée invalide").max(PROGRAMME_PERSO.ID_MAX);

// Une case à cocher (échauffement, cardio du carnet) ne travaille aucun muscle : elle n'entre ni dans le volume ni dans les records.
export const exercicePersoSchema = z
  .object({
    id: identifiantPersoSchema,
    nom: texte(PROGRAMME_PERSO.NOM_MAX),
    primaires: z.array(z.enum(MUSCLES)).max(MUSCLES.length),
    secondaires: z.array(z.enum(MUSCLES)).max(MUSCLES.length).default([]),
    materiel: z.enum(MATERIELS),
    polyarticulaire: z.boolean(),
    unite: z.enum(["reps", "s"]).default("reps"),
    aCocher: z.boolean().default(false),
  })
  .refine((e) => e.aCocher || e.primaires.length > 0, { message: "Au moins un muscle principal", path: ["primaires"] });

export const exercicesPersoSchema = z.array(exercicePersoSchema).max(PROGRAMME_PERSO.EXERCICES_MAX);

const charge = z.number().min(0).max(SAISIE_SEANCE.CHARGE_MAX_KG).nullish();
const reps = z.number().int().min(1).max(PROGRAMME_PERSO.REPS_MAX);

const varianteSchema = z
  .object({
    exerciceId: z.string().min(1).max(PROGRAMME_PERSO.ID_MAX),
    repsMin: reps.optional(),
    repsMax: reps.optional(),
    chargeDepartKg: charge,
    consigne: texteFacultatif(PROGRAMME_PERSO.TEXTE_MAX),
    geste: texteFacultatif(PROGRAMME_PERSO.LIEN_MAX),
  })
  .refine((v) => v.repsMin === undefined || v.repsMax === undefined || v.repsMax >= v.repsMin, "Répétitions : maximum sous le minimum");

export const creneauSchema = z
  .object({
    exerciceId: z.string().min(1).max(PROGRAMME_PERSO.ID_MAX),
    series: z.number().int().min(1).max(SAISIE_SEANCE.SERIES_MAX),
    repsMin: reps,
    repsMax: reps,
    reposS: z.number().int().min(0).max(PROGRAMME_PERSO.REPOS_MAX_S).nullish(),
    chargeDepartKg: charge,
    superset: z.enum(["A", "B"]).nullish(),
    zone: texteFacultatif(PROGRAMME_PERSO.ZONE_MAX),
    consigne: texteFacultatif(PROGRAMME_PERSO.TEXTE_MAX),
    geste: texteFacultatif(PROGRAMME_PERSO.LIEN_MAX),
    sousTitre: texteFacultatif(PROGRAMME_PERSO.TEXTE_MAX),
    variante: varianteSchema.nullish(),
  })
  .refine((c) => c.repsMax >= c.repsMin, "Répétitions : maximum sous le minimum");

// Le document rangé en jsonb : `jourId` est l'identifiant de la journée dans le programme.
export const jourDocumentSchema = z.object({
  jourId: jourIdSchema,
  nom: texte(PROGRAMME_PERSO.NOM_MAX),
  creneaux: z.array(creneauSchema).max(PROGRAMME_PERSO.CRENEAUX_MAX),
  maison: z.array(creneauSchema).min(1).max(PROGRAMME_PERSO.CRENEAUX_MAX).nullish(),
});

// Pose ou remplace la version maison d'une journée d'un programme personnel.
export const versionMaisonSchema = z.object({
  programmeId: z.string().min(1).max(PROGRAMME_PERSO.ID_MAX),
  jourId: jourIdSchema,
  creneaux: z.array(creneauSchema).min(1).max(PROGRAMME_PERSO.CRENEAUX_MAX),
});

export const joursDocumentSchema = z
  .array(jourDocumentSchema)
  .min(1, "Au moins une journée")
  .max(PROGRAMME_PERSO.JOURS_MAX)
  .refine((jours) => new Set(jours.map((j) => j.jourId)).size === jours.length, "Deux journées portent le même identifiant");

export const programmePersoSchema = z.object({
  id: identifiantPersoSchema,
  nom: texte(PROGRAMME_PERSO.NOM_MAX),
  description: z.string().trim().max(PROGRAMME_PERSO.DESCRIPTION_MAX).default(""),
  seancesParSemaine: z.number().int().min(1).max(PLANNING.DIMANCHE),
  jours: joursDocumentSchema,
});

export const jourSemaineSchema = z.number().int().min(PLANNING.LUNDI).max(PLANNING.DIMANCHE);

export const definirJourSchema = z.object({
  programmeId: z.string().min(1).max(PROGRAMME_PERSO.ID_MAX),
  jourSemaine: jourSemaineSchema,
  jourId: jourIdSchema,
});

export const retirerJourSchema = z.object({
  programmeId: z.string().min(1).max(PROGRAMME_PERSO.ID_MAX),
  jourSemaine: jourSemaineSchema,
});

// Suppression d'un programme ou d'un exercice personnel : l'identifiant seul, jamais celui du code.
export const idPersoSchema = z.object({ id: identifiantPersoSchema });

export type ExercicePersoSaisie = z.infer<typeof exercicePersoSchema>;
export type ExercicePersoEntree = z.input<typeof exercicePersoSchema>;
export type ProgrammePersoEntree = z.input<typeof programmePersoSchema>;
export type ProgrammePersoSaisie = z.infer<typeof programmePersoSchema>;
export type VersionMaisonSaisie = z.infer<typeof versionMaisonSchema>;
export type JourDocument = z.infer<typeof jourDocumentSchema>;
