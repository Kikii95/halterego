import { and, asc, eq } from "drizzle-orm";
import { produitStock, type NewProduitStock, type ProduitStockRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB de l'inventaire d'aliments (ADR-0005 §5). Id tiré par l'appelant : même id = même produit.

export type ChampsProduit = Pick<NewProduitStock, "nom" | "quantite" | "categorie" | "kcal" | "proteines" | "unite">;

export async function listerStock(accountId: string, database: DB = defaultDb): Promise<ProduitStockRecord[]> {
  return database
    .select()
    .from(produitStock)
    .where(eq(produitStock.accountId, accountId))
    .orderBy(asc(produitStock.categorie), asc(produitStock.nom), asc(produitStock.id));
}

export async function findProduit(accountId: string, id: string, database: DB = defaultDb): Promise<ProduitStockRecord | null> {
  const [row] = await database
    .select()
    .from(produitStock)
    .where(and(eq(produitStock.accountId, accountId), eq(produitStock.id, id)))
    .limit(1);
  return row ?? null;
}

// Rejouable (import, « Annuler » d'un retrait) : un produit déjà présent n'est jamais réécrit. Rend le nombre créé.
export async function ajouterProduits(produits: readonly NewProduitStock[], database: DB = defaultDb): Promise<number> {
  if (produits.length === 0) return 0;
  const rows = await database
    .insert(produitStock)
    .values([...produits])
    .onConflictDoNothing({ target: produitStock.id })
    .returning({ id: produitStock.id });
  return rows.length;
}

export async function modifierProduit(accountId: string, id: string, champs: ChampsProduit, database: DB = defaultDb): Promise<ProduitStockRecord | null> {
  const [row] = await database
    .update(produitStock)
    .set({ ...champs, updatedAt: new Date() })
    .where(and(eq(produitStock.accountId, accountId), eq(produitStock.id, id)))
    .returning();
  return row ?? null;
}

// Rend la ligne retirée : l'écran la garde pour l'« Annuler », qui la réécrit par `ajouterProduits`.
export async function retirerProduit(accountId: string, id: string, database: DB = defaultDb): Promise<ProduitStockRecord | null> {
  const [row] = await database
    .delete(produitStock)
    .where(and(eq(produitStock.accountId, accountId), eq(produitStock.id, id)))
    .returning();
  return row ?? null;
}

export const stockRepository = { listerStock, findProduit, ajouterProduits, modifierProduit, retirerProduit };
