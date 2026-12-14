import type { z } from "zod";
import { STOCK } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { ProduitStockRecord } from "@/db/schema";
import { minutesLocales, repasDeLHeure, type Repas } from "@/lib/foods";
import { jourCalendaire, ligneDepuisStock } from "@/lib/nutrition";
import {
  ajoutProduitSchema,
  modifierProduitSchema,
  produitEnRepasSchema,
  produitIdSchema,
  remiseProduitSchema,
} from "@/lib/validation/stock";
import { stockRepository } from "../repositories/stock.repo";
import { fuseauDuCompte } from "./fuseau";
import { ajouterRepasLibre } from "./journal-ecriture.service";

// Le stock d'aliments (ADR-0005 § 5) : liste par catégorie, ajout, modification, retrait annulable,
// et « en faire un repas » (une ligne libre dont kcal et protéines sont calculées par le moteur).

function lire<S extends z.ZodType>(schema: S, saisie: unknown): z.infer<S> {
  const parsed = schema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  return parsed.data;
}

export type ProduitStock = ProduitStockRecord;

export interface GroupeStock {
  categorie: string;
  produits: ProduitStockRecord[];
}

// Les catégories de la liste d'abord, dans son ordre ; une catégorie inconnue (import) vient après, sans être perdue.
export async function listerStockParCategorie(accountId: string): Promise<GroupeStock[]> {
  const produits = await stockRepository.listerStock(accountId);
  const groupes = new Map<string, ProduitStockRecord[]>();
  for (const categorie of STOCK.CATEGORIES) groupes.set(categorie, []);
  for (const p of produits) groupes.set(p.categorie, [...(groupes.get(p.categorie) ?? []), p]);
  return [...groupes].filter(([, liste]) => liste.length > 0).map(([categorie, liste]) => ({ categorie, produits: liste }));
}

export async function ajouterProduit(accountId: string, saisie: unknown): Promise<void> {
  const produit = lire(ajoutProduitSchema, saisie);
  await stockRepository.ajouterProduits([{ ...produit, accountId }]);
}

export async function modifierProduit(accountId: string, saisie: unknown): Promise<ProduitStockRecord> {
  const { id, ...champs } = lire(modifierProduitSchema, saisie);
  const produit = await stockRepository.modifierProduit(accountId, id, champs);
  if (!produit) throw new AppError("not_found", "Produit introuvable");
  return produit;
}

// Rend la ligne retirée : l'écran la garde le temps de l'annonce et la renvoie à `remettreProduit` pour annuler.
export async function retirerProduit(accountId: string, saisie: unknown): Promise<ProduitStockRecord> {
  const { id } = lire(produitIdSchema, saisie);
  const produit = await stockRepository.retirerProduit(accountId, id);
  if (!produit) throw new AppError("not_found", "Produit introuvable");
  return produit;
}

// « Annuler » : réécrit la ligne sous le même identifiant ; rejouée, elle n'ajoute rien. Vrai si elle a été recréée.
export async function remettreProduit(accountId: string, saisie: unknown): Promise<boolean> {
  const produit = lire(remiseProduitSchema, saisie);
  return (await stockRepository.ajouterProduits([{ ...produit, accountId }])) > 0;
}

export async function produitEnRepas(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const { id, produitId, quantite, jour, repas } = lire(produitEnRepasSchema, saisie);
  const produit = await stockRepository.findProduit(accountId, produitId);
  if (!produit) throw new AppError("not_found", "Produit introuvable");
  const ligne = ligneDepuisStock(produit, quantite);
  if (!ligne) throw new AppError("validation_error", "Quantité invalide");
  await ajouterRepasLibre(accountId, { id, jour, repas, nom: ligne.nom, kcal: ligne.kcal, proteines: ligne.proteinesG }, maintenant);
}

export interface ContexteRepas {
  jour: string;
  repasPropose: Repas;
}

// Où tombe « en faire un repas » : le jour du compte (son fuseau) et le repas de l'heure.
export async function contexteRepasDuJour(accountId: string, maintenant: Date = new Date()): Promise<ContexteRepas> {
  const timezone = await fuseauDuCompte(accountId);
  return { jour: jourCalendaire(timezone, maintenant), repasPropose: repasDeLHeure(minutesLocales(timezone, maintenant)) };
}
