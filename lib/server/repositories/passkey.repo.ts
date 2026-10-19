import { and, asc, count, eq } from "drizzle-orm";
import { passkey, type NewPasskey, type PasskeyRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function listByAccount(accountId: string, database: DB = defaultDb): Promise<PasskeyRecord[]> {
  return database.select().from(passkey).where(eq(passkey.accountId, accountId)).orderBy(asc(passkey.createdAt));
}

export async function findById(id: string, database: DB = defaultDb): Promise<PasskeyRecord | null> {
  const rows = await database.select().from(passkey).where(eq(passkey.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function countByAccount(accountId: string, database: DB = defaultDb): Promise<number> {
  const [row] = await database.select({ n: count() }).from(passkey).where(eq(passkey.accountId, accountId));
  return row?.n ?? 0;
}

export async function insert(row: NewPasskey, database: DB = defaultDb): Promise<void> {
  await database.insert(passkey).values(row);
}

export async function touch(id: string, counter: number, database: DB = defaultDb): Promise<void> {
  await database.update(passkey).set({ counter, lastUsedAt: new Date() }).where(eq(passkey.id, id));
}

// Filtre par compte : on ne supprime que ses propres passkeys.
export async function remove(accountId: string, id: string, database: DB = defaultDb): Promise<boolean> {
  const deleted = await database
    .delete(passkey)
    .where(and(eq(passkey.id, id), eq(passkey.accountId, accountId)))
    .returning({ id: passkey.id });
  return deleted.length > 0;
}

export const passkeyRepository = { listByAccount, findById, countByAccount, insert, touch, remove };
