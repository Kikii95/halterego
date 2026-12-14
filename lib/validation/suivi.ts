import { z } from "zod";
import { PROGRAMME_PERSO, SUIVI_ENTRAINEMENT, SUIVI_REPAS } from "@/core/constants";

// Entrées du suivi : le nombre de semaines est borné, le mois est un mois civil « AAAA-MM ».
export const suiviEntrainementSchema = z.object({
  semaines: z
    .number({ message: "Nombre de semaines invalide" })
    .int("Nombre de semaines invalide")
    .min(1, "Au moins une semaine")
    .max(SUIVI_ENTRAINEMENT.SEMAINES_MAX, `Au plus ${SUIVI_ENTRAINEMENT.SEMAINES_MAX} semaines`)
    .default(SUIVI_ENTRAINEMENT.SEMAINES_DEFAUT),
});

export const progressionExerciceSchema = z.object({
  exerciceId: z.string({ message: "Exercice invalide" }).trim().min(1, "Exercice invalide").max(PROGRAMME_PERSO.ID_MAX, "Exercice invalide"),
});

export const suiviRepasSchema = z.discriminatedUnion("periode", [
  z.object({ periode: z.literal("7j") }),
  z.object({
    periode: z.literal("mois"),
    mois: z.string({ message: "Mois invalide (AAAA-MM)" }).regex(SUIVI_REPAS.FORMAT_MOIS, "Mois invalide (AAAA-MM)").optional(),
  }),
]);
