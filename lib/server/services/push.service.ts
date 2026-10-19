import { AppError } from "@/core/errors";
import { pushRepository } from "../repositories/push.repo";
import { isPushConfigured } from "../push/vapid";

export { isPushConfigured };

export interface BrowserSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

function parseSubscription(raw: unknown): BrowserSubscription {
  const sub = raw as Partial<BrowserSubscription> | null;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    throw new AppError("validation_error", "Abonnement push invalide");
  }
  return { endpoint, keys: { p256dh, auth } };
}

export async function saveSubscription(
  accountId: string,
  raw: unknown,
  userAgent: string | null,
): Promise<void> {
  if (!isPushConfigured()) throw new AppError("conflict", "Notifications non configurees");
  const sub = parseSubscription(raw);
  await pushRepository.upsertByEndpoint({
    accountId,
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    userAgent,
  });
}

export async function removeSubscription(endpoint: string): Promise<void> {
  if (!endpoint) throw new AppError("validation_error", "Endpoint manquant");
  await pushRepository.deactivateByEndpoint(endpoint);
}
