import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { alimentOff, alimentPerso, rechercheOff, type AlimentOffRecord, type AlimentPersoRecord } from "@/db/schema";
import type { Aliment } from "@/lib/foods";
import { defaultDb, type DB } from "./base";

// Accès DB des aliments : les tiens (perso) et le cache des produits Open Food Facts.

export async function listerPerso(accountId: string, database: DB = defaultDb): Promise<AlimentPersoRecord[]> {
  return database.select().from(alimentPerso).where(eq(alimentPerso.accountId, accountId)).orderBy(desc(alimentPerso.createdAt));
}

export async function findPerso(id: string, accountId: string, database: DB = defaultDb): Promise<AlimentPersoRecord | null> {
  const [row] = await database
    .select()
    .from(alimentPerso)
    .where(and(eq(alimentPerso.id, id), eq(alimentPerso.accountId, accountId)))
    .limit(1);
  return row ?? null;
}

type NouvelAlimentPerso = Omit<typeof alimentPerso.$inferInsert, "id" | "createdAt">;

export async function creerPerso(input: NouvelAlimentPerso, database: DB = defaultDb): Promise<AlimentPersoRecord> {
  const [row] = await database.insert(alimentPerso).values(input).returning();
  if (!row) throw new Error("aliment perso non créé");
  return row;
}

export async function findOff(codes: readonly string[], database: DB = defaultDb): Promise<AlimentOffRecord[]> {
  if (codes.length === 0) return [];
  return database.select().from(alimentOff).where(inArray(alimentOff.code, [...codes]));
}

// Une fiche plus récente remplace l'ancienne (le produit a pu être corrigé sur Open Food Facts).
export async function enregistrerOff(aliments: readonly Aliment[], database: DB = defaultDb): Promise<void> {
  for (const a of aliments) {
    const valeurs = { nom: a.nom, marque: a.detail, kcal: a.kcal, proteines: a.proteines, glucides: a.glucides, lipides: a.lipides, portionG: a.portionG };
    await database
      .insert(alimentOff)
      .values({ code: a.ref, ...valeurs })
      .onConflictDoUpdate({ target: alimentOff.code, set: { ...valeurs, majA: new Date() } });
  }
}

export async function findRechercheOff(requete: string, depuis: Date, database: DB = defaultDb): Promise<string[] | null> {
  const [row] = await database
    .select({ codes: rechercheOff.codes })
    .from(rechercheOff)
    .where(and(eq(rechercheOff.requete, requete), gt(rechercheOff.majA, depuis)))
    .limit(1);
  return row?.codes ?? null;
}

export async function enregistrerRechercheOff(requete: string, codes: string[], database: DB = defaultDb): Promise<void> {
  await database
    .insert(rechercheOff)
    .values({ requete, codes })
    .onConflictDoUpdate({ target: rechercheOff.requete, set: { codes, majA: new Date() } });
}

export const alimentRepository = {
  listerPerso,
  findPerso,
  creerPerso,
  findOff,
  enregistrerOff,
  findRechercheOff,
  enregistrerRechercheOff,
};
