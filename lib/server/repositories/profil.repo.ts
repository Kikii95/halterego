import { eq } from "drizzle-orm";
import { profil, type NewProfil, type ProfilRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function findByAccount(accountId: string, database: DB = defaultDb): Promise<ProfilRecord | null> {
  const [row] = await database.select().from(profil).where(eq(profil.accountId, accountId)).limit(1);
  return row ?? null;
}

// Une ligne par compte : création au premier calcul, mise à jour ensuite.
export async function upsert(input: NewProfil, database: DB = defaultDb): Promise<void> {
  const { accountId: _cle, createdAt: _creation, ...champs } = input;
  await database
    .insert(profil)
    .values(input)
    .onConflictDoUpdate({ target: profil.accountId, set: { ...champs, updatedAt: new Date() } });
}

export const profilRepository = { findByAccount, upsert };
