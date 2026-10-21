import { z } from "zod";
import { JOURNAL, PROFIL } from "@/core/constants";
import { REPAS } from "@/lib/foods/repas";

// Saisies du journal alimentaire : tout est revérifié côté serveur, l'aliment est relu à sa source.

const jour = z.iso.date({ message: "Date invalide" });
const quantiteG = z.number().positive("Quantité nulle").max(JOURNAL.QUANTITE_MAX_G, `Au plus ${JOURNAL.QUANTITE_MAX_G} g`);
const reference = {
  source: z.enum(["ciqual", "off", "perso"]),
  ref: z.string().min(1).max(64),
};

export const ajoutLigneSchema = z.object({ id: z.uuid(), jour, repas: z.enum(REPAS), ...reference, quantiteG });

export const quantiteLigneSchema = z.object({ id: z.uuid(), quantiteG });

export const ligneIdSchema = z.object({ id: z.uuid() });

export const copierHierSchema = z.object({ jour, repas: z.enum(REPAS).nullable() });

export const favoriSchema = z.object(reference);

export const peseeSchema = z.object({
  jour,
  poidsKg: z.number().min(PROFIL.POIDS_MIN_KG, `Au moins ${PROFIL.POIDS_MIN_KG} kg`).max(PROFIL.POIDS_MAX_KG, `Au plus ${PROFIL.POIDS_MAX_KG} kg`),
});

const pour100 = (max: number, nom: string) => z.number().min(0, `${nom} négatif`).max(max, `${nom} : au plus ${max} pour 100 g`);

export const alimentPersoSchema = z
  .object({
    nom: z.string().trim().min(1, "Donne-lui un nom").max(JOURNAL.NOM_MAX),
    kcal: pour100(JOURNAL.KCAL_100G_MAX, "Énergie"),
    proteines: pour100(JOURNAL.MACRO_100G_MAX, "Protéines"),
    glucides: pour100(JOURNAL.MACRO_100G_MAX, "Glucides"),
    lipides: pour100(JOURNAL.MACRO_100G_MAX, "Lipides"),
    portionG: quantiteG.nullable(),
  })
  .refine((a) => a.proteines + a.glucides + a.lipides <= JOURNAL.MACRO_100G_MAX, "Plus de 100 g de macros dans 100 g d'aliment");

export const rechercheSchema = z.string().trim().max(JOURNAL.NOM_MAX);

export type AjoutLigneSaisie = z.infer<typeof ajoutLigneSchema>;
export type AlimentPersoSaisie = z.infer<typeof alimentPersoSchema>;
