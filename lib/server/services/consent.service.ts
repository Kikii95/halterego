import {
  CONSENT_CONNECTEUR,
  CONSENT_POLICY_VERSION,
  MESSAGE_CONSENTEMENT_REQUIS,
  MESSAGE_CONSENTEMENT_SANTE_REQUIS,
  REQUIRED_CONSENT,
  type ConsentPurpose,
} from "@/core/constants";
import { AppError } from "@/core/errors";
import { consentRepository } from "../repositories/consent.repo";

export type ConsentState = Record<ConsentPurpose, boolean>;

export async function getConsentState(accountId: string): Promise<ConsentState> {
  const active = await consentRepository.listActive(accountId);
  const state: ConsentState = {
    store_health_data: false,
    analytics: false,
    push_reminders: false,
    claude_connector: false,
  };
  for (const row of active) state[row.purpose] = row.granted;
  return state;
}

export async function hasRequiredConsent(accountId: string): Promise<boolean> {
  const state = await getConsentState(accountId);
  return state[REQUIRED_CONSENT];
}

export interface ConsentMeta {
  ip?: string | null;
  userAgent?: string | null;
}

export async function setConsent(
  accountId: string,
  purpose: ConsentPurpose,
  granted: boolean,
  meta: ConsentMeta = {},
): Promise<void> {
  await consentRepository.record({
    accountId,
    purpose,
    granted,
    version: CONSENT_POLICY_VERSION,
    ip: meta.ip ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function setConsentBatch(
  accountId: string,
  batch: ConsentState,
  meta: ConsentMeta = {},
): Promise<void> {
  for (const purpose of Object.keys(batch) as ConsentPurpose[]) {
    await setConsent(accountId, purpose, batch[purpose], meta);
  }
}

// Garde des outils de donnees du connecteur MCP : sans consentement connecteur ET sans consentement aux donnees de sante, rien ne part vers Claude.
export async function exigerConsentementConnecteur(accountId: string): Promise<void> {
  const state = await getConsentState(accountId);
  if (!state[CONSENT_CONNECTEUR]) throw new AppError("forbidden", MESSAGE_CONSENTEMENT_REQUIS);
  if (!state[REQUIRED_CONSENT]) throw new AppError("forbidden", MESSAGE_CONSENTEMENT_SANTE_REQUIS);
}
