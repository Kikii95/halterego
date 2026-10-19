import { and, eq } from "drizzle-orm";
import {
  pushSubscription,
  type NewPushSubscription,
  type PushSubscriptionRecord,
} from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function upsertByEndpoint(
  input: NewPushSubscription,
  database: DB = defaultDb,
): Promise<void> {
  await database
    .insert(pushSubscription)
    .values(input)
    .onConflictDoUpdate({
      target: pushSubscription.endpoint,
      set: {
        accountId: input.accountId,
        p256dh: input.p256dh,
        auth: input.auth,
        userAgent: input.userAgent ?? null,
        active: true,
        updatedAt: new Date(),
      },
    });
}

export async function listActive(
  accountId: string,
  database: DB = defaultDb,
): Promise<PushSubscriptionRecord[]> {
  return database
    .select()
    .from(pushSubscription)
    .where(and(eq(pushSubscription.accountId, accountId), eq(pushSubscription.active, true)));
}

export async function deactivateByEndpoint(
  endpoint: string,
  database: DB = defaultDb,
): Promise<void> {
  await database
    .update(pushSubscription)
    .set({ active: false, updatedAt: new Date() })
    .where(eq(pushSubscription.endpoint, endpoint));
}

// Comptes distincts ayant au moins un abonnement actif — cible des rappels planifies.
export async function listAccountIdsWithActive(database: DB = defaultDb): Promise<string[]> {
  const rows = await database
    .selectDistinct({ accountId: pushSubscription.accountId })
    .from(pushSubscription)
    .where(eq(pushSubscription.active, true));
  return rows.map((r) => r.accountId);
}

export const pushRepository = {
  upsertByEndpoint,
  listActive,
  deactivateByEndpoint,
  listAccountIdsWithActive,
};
