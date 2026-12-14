import { z } from "zod";

// Corps de `POST /api/import/carnet` : l'export du carnet décodé, et le choix de reprendre sa cible calorique.
// Le contenu de l'export est lu de façon tolérante par `lib/import/carnet` ; ici seule l'enveloppe est vérifiée.
export const importCarnetSchema = z
  .object({
    export: z.record(z.string(), z.unknown(), { message: "Export du carnet manquant (un objet JSON est attendu)" }),
    reprendreCible: z.boolean({ message: "reprendreCible : vrai ou faux" }).default(false),
  })
  .strict();

export type ImportCarnetSaisie = z.infer<typeof importCarnetSchema>;
