import { z } from "zod";

// Validation du bilan du dimanche : seuls le jour et deux choix viennent du téléphone, tout le reste est recalculé.
export const validationBilanSchema = z.object({
  jour: z.iso.date({ message: "Date invalide" }),
  fatigue: z.boolean(),
  semaineAllegee: z.boolean(),
});
