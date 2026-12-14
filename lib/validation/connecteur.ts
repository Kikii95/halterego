import { z } from "zod";
import { CONNECTEUR, PROPOSITION_ECRITURE } from "@/core/constants";
import { decalerJour } from "@/lib/nutrition/jours";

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
