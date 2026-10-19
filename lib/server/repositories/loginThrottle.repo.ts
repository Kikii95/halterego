import { eq } from "drizzle-orm";
import {
  loginThrottle,
  type LoginThrottleRecord,
  type NewLoginThrottle,
} from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function findByIdentifier(
  identifier: string,
  database: DB = defaultDb,
): Promise<LoginThrottleRecord | null> {
  const rows = await database
    .select()
    .from(loginThrottle)
    .where(eq(loginThrottle.identifier, identifier))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsert(
  entry: NewLoginThrottle,
  database: DB = defaultDb,
): Promise<void> {
  await database
    .insert(loginThrottle)
    .values(entry)
    .onConflictDoUpdate({
      target: loginThrottle.identifier,
      set: {
        failedCount: entry.failedCount ?? 0,
        lockedUntil: entry.lockedUntil ?? null,
        windowStartedAt: entry.windowStartedAt ?? new Date(),
        updatedAt: new Date(),
      },
    });
}

export async function clear(identifier: string, database: DB = defaultDb): Promise<void> {
  await database.delete(loginThrottle).where(eq(loginThrottle.identifier, identifier));
}

export const loginThrottleRepository = { findByIdentifier, upsert, clear };
