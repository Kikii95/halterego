import { and, eq, isNull } from "drizzle-orm";
import type { ConsentPurpose } from "@/core/constants";
import { consentRecord, type ConsentRecordRow } from "@/db/schema";
import { defaultDb, type DB } from "./base";

export async function listActive(
  accountId: string,
  database: DB = defaultDb,
): Promise<ConsentRecordRow[]> {
  return database
    .select()
    .from(consentRecord)
    .where(and(eq(consentRecord.accountId, accountId), isNull(consentRecord.revokedAt)));
}

export interface ConsentInput {
  accountId: string;
  purpose: ConsentPurpose;
  granted: boolean;
  version: string;
  ip?: string | null;
  userAgent?: string | null;
}

// Une seule ligne active par finalite : on revoque l'active puis on insere la nouvelle
// (grant OU revoke), conservant la piste d'audit.
export async function record(input: ConsentInput, database: DB = defaultDb): Promise<void> {
  await database
    .update(consentRecord)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(consentRecord.accountId, input.accountId),
        eq(consentRecord.purpose, input.purpose),
        isNull(consentRecord.revokedAt),
      ),
    );
  await database.insert(consentRecord).values({
    accountId: input.accountId,
    purpose: input.purpose,
    granted: input.granted,
    version: input.version,
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
  });
}

export const consentRepository = { listActive, record };
