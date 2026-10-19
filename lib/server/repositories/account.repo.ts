import { eq, sql } from "drizzle-orm";
import {
  userAccount,
  type NewUserAccount,
  type UserAccountRecord,
} from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function findByEmail(
  email: string,
  database: DB = defaultDb,
): Promise<UserAccountRecord | null> {
  const rows = await database
    .select()
    .from(userAccount)
    .where(sql`lower(${userAccount.email}) = lower(${email})`)
    .limit(1);
  return rows[0] ?? null;
}

export async function findById(
  id: string,
  database: DB = defaultDb,
): Promise<UserAccountRecord | null> {
  const rows = await database.select().from(userAccount).where(eq(userAccount.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function create(
  input: NewUserAccount,
  database: DB = defaultDb,
): Promise<UserAccountRecord> {
  const rows = await database.insert(userAccount).values(input).returning();
  const row = rows[0];
  if (!row) throw new Error("account creation returned no row");
  return row;
}

export async function updatePassword(
  id: string,
  passwordHash: string,
  database: DB = defaultDb,
): Promise<void> {
  await database
    .update(userAccount)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(userAccount.id, id));
}

export async function updateEmail(id: string, email: string, database: DB = defaultDb): Promise<void> {
  await database.update(userAccount).set({ email, updatedAt: new Date() }).where(eq(userAccount.id, id));
}

export async function findBySetupHash(
  setupTokenHash: string,
  database: DB = defaultDb,
): Promise<UserAccountRecord | null> {
  const rows = await database
    .select()
    .from(userAccount)
    .where(eq(userAccount.setupTokenHash, setupTokenHash))
    .limit(1);
  return rows[0] ?? null;
}

export async function setSetupToken(
  id: string,
  setupTokenHash: string,
  setupExpiresAt: Date,
  database: DB = defaultDb,
): Promise<void> {
  await database
    .update(userAccount)
    .set({ setupTokenHash, setupExpiresAt, updatedAt: new Date() })
    .where(eq(userAccount.id, id));
}

// Premiere connexion : pose le mot de passe et consomme le lien (usage unique).
export async function completeSetup(id: string, passwordHash: string, database: DB = defaultDb): Promise<void> {
  await database
    .update(userAccount)
    .set({ passwordHash, setupTokenHash: null, setupExpiresAt: null, updatedAt: new Date() })
    .where(eq(userAccount.id, id));
}

export const accountRepository = {
  findByEmail,
  findById,
  findBySetupHash,
  create,
  updatePassword,
  updateEmail,
  setSetupToken,
  completeSetup,
};
