import { and, desc, eq, lte } from "drizzle-orm";
import { bilan, type BilanRecord, type NewBilan } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB des bilans du dimanche. Toujours filtré par compte.

// Le bilan en vigueur à une date : le plus récent dont le dimanche est ce jour ou avant.
export async function bilanEnVigueur(accountId: string, jour: string, database: DB = defaultDb): Promise<BilanRecord | null> {
  const [row] = await database
    .select()
    .from(bilan)
    .where(and(eq(bilan.accountId, accountId), lte(bilan.jour, jour)))
    .orderBy(desc(bilan.jour))
    .limit(1);
  return row ?? null;
}

export async function derniersBilans(accountId: string, limite: number, database: DB = defaultDb): Promise<BilanRecord[]> {
  return database.select().from(bilan).where(eq(bilan.accountId, accountId)).orderBy(desc(bilan.jour)).limit(limite);
}

export async function dernierAllegement(accountId: string, database: DB = defaultDb): Promise<BilanRecord | null> {
  const [row] = await database
    .select()
    .from(bilan)
    .where(and(eq(bilan.accountId, accountId), eq(bilan.semaineAllegee, true)))
    .orderBy(desc(bilan.jour))
    .limit(1);
  return row ?? null;
}

// Rejouable : valider deux fois le même dimanche garde le premier bilan.
export async function enregistrer(input: NewBilan, database: DB = defaultDb): Promise<boolean> {
  const rows = await database.insert(bilan).values(input).onConflictDoNothing().returning({ jour: bilan.jour });
  return rows.length > 0;
}

export async function toutPourExport(accountId: string, database: DB = defaultDb): Promise<BilanRecord[]> {
  return database.select().from(bilan).where(eq(bilan.accountId, accountId)).orderBy(bilan.jour);
}

export const bilanRepository = { bilanEnVigueur, derniersBilans, dernierAllegement, enregistrer, toutPourExport };
