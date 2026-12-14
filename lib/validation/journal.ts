import { z } from "zod";
import { JOURNAL, PROFIL, REPAS_LIBRE } from "@/core/constants";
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

const nomRepas = z.string().trim().min(1, "Donne un nom au repas").max(JOURNAL.NOM_MAX, `Nom : ${JOURNAL.NOM_MAX} caractères au plus`);
const kcalRepas = z.number({ message: "Énergie invalide" }).min(0, "Énergie négative").max(REPAS_LIBRE.KCAL_MAX, `Au plus ${REPAS_LIBRE.KCAL_MAX} kcal pour un repas`);
const proteinesRepas = z
  .number({ message: "Protéines invalides" })
  .min(0, "Protéines négatives")
  .max(REPAS_LIBRE.PROTEINES_MAX_G, `Au plus ${REPAS_LIBRE.PROTEINES_MAX_G} g de protéines pour un repas`);
const macroFacultative = (libelle: string, max: number) =>
  z
    .number({ message: `${libelle} invalides` })
    .min(0, `${libelle} négatifs`)
    .max(max, `Au plus ${max} g de ${libelle.toLowerCase()} pour un repas`)
    .nullish()
    .transform((g) => g ?? null);
const champsRepasLibre = {
  repas: z.enum(REPAS),
  nom: nomRepas,
  kcal: kcalRepas,
  proteines: proteinesRepas,
  glucides: macroFacultative("Glucides", REPAS_LIBRE.GLUCIDES_MAX_G),
  lipides: macroFacultative("Lipides", REPAS_LIBRE.LIPIDES_MAX_G),
};

export const ajoutRepasLibreSchema = z.object({ id: z.uuid(), jour, ...champsRepasLibre });

export const modifierRepasLibreSchema = z.object({ id: z.uuid(), ...champsRepasLibre });

export type AjoutLigneSaisie = z.infer<typeof ajoutLigneSchema>;
export type AlimentPersoSaisie = z.infer<typeof alimentPersoSchema>;
