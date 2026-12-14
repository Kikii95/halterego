import { z } from "zod";
import { PROPOSITION_ECRITURE as LIMITE } from "@/core/constants";

// Écriture d'une séance à proposer (import, connecteur) : on ne garde que ce que la fiche affiche (ADR-0005 § 7).

const FORME_ID = /^[a-z0-9][a-z0-9_-]*$/;

const texte = z.string().trim().min(1).max(LIMITE.TEXTE_MAX);
const textes = z.array(texte).max(LIMITE.LIGNES_MAX).default([]);

const exerciceSchema = z.object({
  n: texte,
  series: texte.optional(),
  repos: texte.optional(),
  travaille: texte.optional(),
  geste: texte.optional(),
  q: texte.optional(),
});

const blocSchema = z.object({
  nom: texte.nullish(),
  ex: z.array(exerciceSchema).max(LIMITE.EXERCICES_MAX).default([]),
});

const questionSchema = z.object({ q: texte.nullish(), r: texte.nullish() });

export const contenuPropositionSchema = z.object({
  blocs: z.array(blocSchema).min(1, "Au moins un bloc").max(LIMITE.BLOCS_MAX),
  regles: textes,
  eviter: textes,
  questions: z.array(questionSchema).max(LIMITE.LIGNES_MAX).default([]),
  pour: texte.optional(),
  duree: texte.optional(),
  chapeau: texte.optional(),
  note: texte.optional(),
});

export const propositionEcritureSchema = z.object({
  id: z.string().max(LIMITE.ID_MAX).regex(FORME_ID, "Identifiant : minuscules, chiffres, tirets"),
  titre: z.string().trim().min(1, "Titre requis").max(LIMITE.TITRE_MAX),
  contenu: contenuPropositionSchema,
  creeA: z.coerce.date().optional(),
});

export type PropositionEcriture = z.input<typeof propositionEcritureSchema>;
