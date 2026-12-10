import { z } from "zod";
import { JOURNAL, STOCK } from "@/core/constants";
import { REPAS } from "@/lib/foods/repas";

// Saisies du stock d'aliments. kcal et protéines : pour 100 g, ou par unité quand `unite` est posée.

const nom = z.string().trim().min(1, "Donne un nom au produit").max(STOCK.NOM_MAX, `Nom : ${STOCK.NOM_MAX} caractères au plus`);
const quantite = z.string().trim().min(1, "Note une quantité").max(STOCK.QUANTITE_TEXTE_MAX, `Quantité : ${STOCK.QUANTITE_TEXTE_MAX} caractères au plus`);
const categorie = z.enum(STOCK.CATEGORIES, { message: "Catégorie inconnue" });
const kcal = z.number({ message: "Énergie invalide" }).min(0, "Énergie négative").max(STOCK.KCAL_MAX, `Au plus ${STOCK.KCAL_MAX} kcal`);
const proteines = z.number({ message: "Protéines invalides" }).min(0, "Protéines négatives").max(STOCK.PROTEINES_MAX_G, `Au plus ${STOCK.PROTEINES_MAX_G} g`);
const unite = z.string().trim().min(1, "Unité vide").max(STOCK.UNITE_MAX, `Unité : ${STOCK.UNITE_MAX} caractères au plus`).nullable();

const champs = { nom, quantite, categorie, kcal, proteines, unite };

export const ajoutProduitSchema = z.object({ id: z.uuid(), ...champs });

export const modifierProduitSchema = z.object({ id: z.uuid(), ...champs });

export const produitIdSchema = z.object({ id: z.uuid() });

// « Annuler » d'un retrait : la ligne rendue par le retrait revient telle quelle (catégorie d'un import comprise).
export const remiseProduitSchema = z.object({
  id: z.uuid(),
  nom,
  quantite,
  categorie: z.string().min(1).max(STOCK.NOM_MAX),
  kcal,
  proteines,
  unite,
  createdAt: z.coerce.date().optional(),
});

export const produitEnRepasSchema = z.object({
  id: z.uuid(),
  produitId: z.uuid(),
  quantite: z.number({ message: "Quantité invalide" }).positive("Quantité nulle").max(JOURNAL.QUANTITE_MAX_G, `Au plus ${JOURNAL.QUANTITE_MAX_G}`),
  jour: z.iso.date({ message: "Date invalide" }),
  repas: z.enum(REPAS),
});

export type AjoutProduitSaisie = z.infer<typeof ajoutProduitSchema>;
