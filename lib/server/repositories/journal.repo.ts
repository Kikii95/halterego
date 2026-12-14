import { and, asc, between, desc, eq, sql } from "drizzle-orm";
import { JOURNAL, NUTRITION, REPAS_LIBRE } from "@/core/constants";
import { favori, ligneRepas, pesee, type FavoriRecord, type LigneRepasRecord, type NewLigneRepas, type PeseeRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB du journal : lignes de repas, favoris, pesées. Toujours filtré par compte.

export async function lignesDuJour(accountId: string, jour: string, database: DB = defaultDb): Promise<LigneRepasRecord[]> {
  return database
    .select()
    .from(ligneRepas)
    .where(and(eq(ligneRepas.accountId, accountId), eq(ligneRepas.jour, jour)))
    // `created_at` vaut `now()`, l'instant de la transaction : les lignes d'un même envoi l'ont en commun, l'identifiant départage.
    .orderBy(asc(ligneRepas.createdAt), asc(ligneRepas.id));
}

// Rejouable : la même ligne envoyée deux fois (double tap, réseau capricieux) n'en crée qu'une.
export async function ajouterLignes(lignes: readonly NewLigneRepas[], database: DB = defaultDb): Promise<number> {
  if (lignes.length === 0) return 0;
  const rows = await database.insert(ligneRepas).values([...lignes]).onConflictDoNothing({ target: ligneRepas.id }).returning({ id: ligneRepas.id });
  return rows.length;
}

export async function findLigne(id: string, database: DB = defaultDb): Promise<LigneRepasRecord | null> {
  const [row] = await database.select().from(ligneRepas).where(eq(ligneRepas.id, id)).limit(1);
  return row ?? null;
}

export async function modifierQuantite(id: string, accountId: string, quantiteG: number, database: DB = defaultDb): Promise<void> {
  await database.update(ligneRepas).set({ quantiteG }).where(and(eq(ligneRepas.id, id), eq(ligneRepas.accountId, accountId)));
}

export type ChampsLigne = Omit<NewLigneRepas, "id" | "accountId" | "createdAt">;

// Rejeu d'une clé du connecteur : la ligne prend tous les champs de la dernière saisie ; sa date de création reste.
export async function remplacerLigne(id: string, accountId: string, champs: ChampsLigne, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .update(ligneRepas)
    .set(champs)
    .where(and(eq(ligneRepas.id, id), eq(ligneRepas.accountId, accountId)))
    .returning({ id: ligneRepas.id });
  return rows.length > 0;
}

// Repas libre (ADR-0005 §4) : une ligne vaut 100 g d'elle-même, glucides et lipides null quand ils sont inconnus.
const SOURCE_LIBRE = REPAS_LIBRE.SOURCE;
const REF_LIBRE = REPAS_LIBRE.REF;

export type RepasLibre = Pick<LigneRepasRecord, "id" | "accountId" | "jour" | "repas" | "nom" | "kcal" | "proteines"> & Partial<Pick<LigneRepasRecord, "glucides" | "lipides">> & { createdAt?: Date };

// Rejouable comme `ajouterLignes` : même id = même repas, jamais réécrit.
export async function ajouterRepasLibre(repas: RepasLibre, database: DB = defaultDb): Promise<void> {
  await ajouterLignes(
    [{ ...repas, glucides: repas.glucides ?? null, lipides: repas.lipides ?? null, source: SOURCE_LIBRE, ref: REF_LIBRE, quantiteG: REPAS_LIBRE.QUANTITE_CONVENTION_G }],
    database,
  );
}

export type ChampsRepasLibre = Pick<LigneRepasRecord, "nom" | "kcal" | "proteines" | "repas"> & Partial<Pick<LigneRepasRecord, "glucides" | "lipides">>;

// Jamais la quantité ni une ligne d'une autre source : rend la ligne modifiée, ou null.
export async function modifierLibre(id: string, accountId: string, champs: ChampsRepasLibre, database: DB = defaultDb): Promise<LigneRepasRecord | null> {
  const [row] = await database
    .update(ligneRepas)
    .set({ ...champs, glucides: champs.glucides ?? null, lipides: champs.lipides ?? null })
    .where(and(eq(ligneRepas.id, id), eq(ligneRepas.accountId, accountId), eq(ligneRepas.source, SOURCE_LIBRE)))
    .returning();
  return row ?? null;
}

export async function supprimerLigne(id: string, accountId: string, database: DB = defaultDb): Promise<void> {
  await database.delete(ligneRepas).where(and(eq(ligneRepas.id, id), eq(ligneRepas.accountId, accountId)));
}

// Les dernières lignes saisies, pour en tirer les aliments récents et leur dernière quantité.
export async function dernieresLignes(accountId: string, database: DB = defaultDb): Promise<LigneRepasRecord[]> {
  return database
    .select()
    .from(ligneRepas)
    .where(eq(ligneRepas.accountId, accountId))
    .orderBy(desc(ligneRepas.createdAt))
    .limit(JOURNAL.RECENTS_LIGNES_LUES);
}

export async function listerFavoris(accountId: string, database: DB = defaultDb): Promise<FavoriRecord[]> {
  return database.select().from(favori).where(eq(favori.accountId, accountId)).orderBy(asc(favori.nom)).limit(JOURNAL.FAVORIS_MAX);
}

export async function ajouterFavori(input: typeof favori.$inferInsert, database: DB = defaultDb): Promise<void> {
  await database.insert(favori).values(input).onConflictDoNothing();
}

export async function retirerFavori(accountId: string, source: FavoriRecord["source"], ref: string, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .delete(favori)
    .where(and(eq(favori.accountId, accountId), eq(favori.source, source), eq(favori.ref, ref)))
    .returning({ ref: favori.ref });
  return rows.length > 0;
}

export async function enregistrerPesee(accountId: string, jour: string, poidsKg: number, database: DB = defaultDb): Promise<void> {
  await database
    .insert(pesee)
    .values({ accountId, jour, poidsKg })
    .onConflictDoUpdate({ target: [pesee.accountId, pesee.jour], set: { poidsKg, updatedAt: new Date() } });
}

// Import : une pesée déjà notée ce jour-là est gardée. Rend le nombre de pesées créées.
export async function ajouterPesees(pesees: readonly (typeof pesee.$inferInsert)[], database: DB = defaultDb): Promise<number> {
  if (pesees.length === 0) return 0;
  const rows = await database.insert(pesee).values([...pesees]).onConflictDoNothing({ target: [pesee.accountId, pesee.jour] }).returning({ jour: pesee.jour });
  return rows.length;
}

export async function peseeDuJour(accountId: string, jour: string, database: DB = defaultDb): Promise<PeseeRecord | null> {
  const [row] = await database.select().from(pesee).where(and(eq(pesee.accountId, accountId), eq(pesee.jour, jour))).limit(1);
  return row ?? null;
}

export async function dernierePesee(accountId: string, database: DB = defaultDb): Promise<PeseeRecord | null> {
  const [row] = await database.select().from(pesee).where(eq(pesee.accountId, accountId)).orderBy(desc(pesee.jour)).limit(1);
  return row ?? null;
}

export async function premierePesee(accountId: string, database: DB = defaultDb): Promise<PeseeRecord | null> {
  const [row] = await database.select().from(pesee).where(eq(pesee.accountId, accountId)).orderBy(asc(pesee.jour)).limit(1);
  return row ?? null;
}

export async function peseesEntre(accountId: string, du: string, au: string, database: DB = defaultDb): Promise<PeseeRecord[]> {
  return database
    .select()
    .from(pesee)
    .where(and(eq(pesee.accountId, accountId), between(pesee.jour, du, au)))
    .orderBy(asc(pesee.jour));
}

// kcal notées par jour, calculées depuis les valeurs figées des lignes (pour 100 g).
export async function kcalParJour(accountId: string, du: string, au: string, database: DB = defaultDb): Promise<{ jour: string; kcal: number }[]> {
  return database
    .select({ jour: ligneRepas.jour, kcal: sql<number>`sum(${ligneRepas.quantiteG} * ${ligneRepas.kcal} / ${NUTRITION.POURCENT})`.mapWith(Number) })
    .from(ligneRepas)
    .where(and(eq(ligneRepas.accountId, accountId), between(ligneRepas.jour, du, au)))
    .groupBy(ligneRepas.jour);
}

export async function toutPourExport(accountId: string, database: DB = defaultDb) {
  const [lignes, favoris, pesees] = await Promise.all([
    database.select().from(ligneRepas).where(eq(ligneRepas.accountId, accountId)).orderBy(asc(ligneRepas.jour), asc(ligneRepas.createdAt)),
    database.select().from(favori).where(eq(favori.accountId, accountId)).orderBy(asc(favori.nom)),
    database.select().from(pesee).where(eq(pesee.accountId, accountId)).orderBy(asc(pesee.jour)),
  ]);
  return { lignes, favoris, pesees };
}

export const journalRepository = {
  lignesDuJour,
  ajouterLignes,
  findLigne,
  modifierQuantite,
  remplacerLigne,
  ajouterRepasLibre,
  modifierLibre,
  supprimerLigne,
  dernieresLignes,
  listerFavoris,
  ajouterFavori,
  retirerFavori,
  enregistrerPesee,
  ajouterPesees,
  peseeDuJour,
  dernierePesee,
  premierePesee,
  peseesEntre,
  kcalParJour,
  toutPourExport,
};
