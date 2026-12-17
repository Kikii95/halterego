import { z } from "zod";
import { CONNECTEUR, CONNECTEUR_ECRITURE, PROPOSITION_ECRITURE, SAISIE_SEANCE } from "@/core/constants";
import { decalerJour } from "@/lib/nutrition/jours";
import { ajoutLigneSchema, ajoutRepasLibreSchema, peseeSchema } from "./journal";
import { exercicePersoSchema, programmePersoSchema, versionMaisonSchema } from "./programme";
import { propositionEcritureSchema } from "./proposition";
import { choixProgrammeSchema, seanceEnteteSchema, serieSchema, terminerSchema } from "./seance";

// Entrées des outils du connecteur Claude (ADR-0004 § 4) : jamais d'identifiant de compte, bornes explicites.

const jour = z.iso.date({ message: "Date invalide : AAAA-MM-JJ" });

export const journeeEntreeSchema = z.object({ jour: jour.optional() });

export const historiqueEntreeSchema = z.object({
  curseur: z.string().min(1).max(CONNECTEUR.CURSEUR_MAX).optional(),
  limite: z
    .number({ message: "Limite invalide" })
    .int("Limite entière")
    .min(1, "Limite : 1 au moins")
    .max(CONNECTEUR.LIMITE_MAX, `Limite : ${CONNECTEUR.LIMITE_MAX} au plus`)
    .optional(),
});

export const seanceEntreeSchema = z.object({ id: z.uuid({ message: "Identifiant de séance invalide" }) });

// Fenêtre inclusive : du premier au dernier jour, FENETRE_MAX_JOURS jours au plus.
// Les contrôles de fenêtre ne tournent que sur deux dates valides (zod les exécute même si un champ a échoué).
const datesValides = (f: { du: string; au: string }) => jour.safeParse(f.du).success && jour.safeParse(f.au).success;

export const peseesEntreeSchema = z
  .object({ du: jour, au: jour })
  .refine((f) => !datesValides(f) || f.du <= f.au, "La date de fin précède celle de début")
  .refine((f) => !datesValides(f) || f.au <= decalerJour(f.du, CONNECTEUR.FENETRE_MAX_JOURS - 1), `Fenêtre de ${CONNECTEUR.FENETRE_MAX_JOURS} jours au plus`);

export const alimentEntreeSchema = z.object({
  requete: z.string().trim().min(1, "Requête vide").max(CONNECTEUR.RECHERCHE_MAX),
});

export const propositionsEntreeSchema = z.object({
  recherche: z.string().trim().max(CONNECTEUR.RECHERCHE_MAX).optional(),
});

export const propositionEntreeSchema = z.object({
  id: z.string().min(1).max(PROPOSITION_ECRITURE.ID_MAX, "Identifiant trop long"),
});

export type HistoriqueEntree = z.infer<typeof historiqueEntreeSchema>;
export type PeseesEntree = z.infer<typeof peseesEntreeSchema>;

// Écriture (ADR-0004 § 4) : `cle` choisie par Claude, 1 à 64 caractères [a-z0-9-] ; l'uuid de la ligne s'en dérive.
const cle = z
  .string()
  .min(1, CONNECTEUR_ECRITURE.CLE_MESSAGE)
  .max(CONNECTEUR.CLE_MAX, CONNECTEUR_ECRITURE.CLE_MESSAGE)
  .regex(new RegExp(CONNECTEUR_ECRITURE.CLE_FORME), CONNECTEUR_ECRITURE.CLE_MESSAGE);

export const peseeEntreeSchema = peseeSchema;

export const repasEntreeSchema = ajoutLigneSchema.omit({ id: true }).extend({ cle });

export const repasLibreEntreeSchema = z.object({
  cle,
  jour: ajoutRepasLibreSchema.shape.jour,
  repas: ajoutRepasLibreSchema.shape.repas,
  nom: ajoutRepasLibreSchema.shape.nom,
  kcal: ajoutRepasLibreSchema.shape.kcal,
  proteinesG: ajoutRepasLibreSchema.shape.proteines,
  glucidesG: ajoutRepasLibreSchema.shape.glucides,
  lipidesG: ajoutRepasLibreSchema.shape.lipides,
});

const entete = seanceEnteteSchema.omit({ id: true });
const detailSerie = serieSchema.shape.serie.omit({ id: true });

export const serieEntreeSchema = z.object({ cle_seance: cle, cle_serie: cle, ...entete.shape, ...detailSerie.shape });

export const terminerEntreeSchema = z.object({ cle_seance: cle, finA: terminerSchema.shape.finA });

const texteNote = z.string().trim().min(1, "Note vide").max(SAISIE_SEANCE.NOTES_MAX_CARACTERES, "Notes trop longues");

export const noteSeanceEntreeSchema = z
  .object({ cle_seance: cle.optional(), id: z.uuid({ message: "Identifiant de séance invalide" }).optional(), texte: texteNote })
  .refine((n) => (n.cle_seance === undefined) !== (n.id === undefined), "Donne cle_seance ou id, pas les deux");

export const programmeEntreeSchema = programmePersoSchema;

// L'identifiant (perso-… ou carnet-…) tient lieu de clé : le même identifiant remplace la fiche, sans doublon.
export const exercicePersoEntreeSchema = exercicePersoSchema;

export const versionMaisonEntreeSchema = versionMaisonSchema;

export const choisirProgrammeEntreeSchema = choixProgrammeSchema;

export const propositionAEcrireSchema = propositionEcritureSchema.omit({ creeA: true });

export type PeseeEntree = z.infer<typeof peseeEntreeSchema>;
export type RepasEntree = z.infer<typeof repasEntreeSchema>;
export type RepasLibreEntree = z.infer<typeof repasLibreEntreeSchema>;
export type SerieEntree = z.infer<typeof serieEntreeSchema>;
export type TerminerEntree = z.infer<typeof terminerEntreeSchema>;
export type NoteSeanceEntree = z.infer<typeof noteSeanceEntreeSchema>;
export type PropositionAEcrire = z.infer<typeof propositionAEcrireSchema>;
