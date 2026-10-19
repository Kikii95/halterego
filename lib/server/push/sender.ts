import webpush from "web-push";
import { PUSH } from "@/core/constants";
import type { PushSubscriptionRecord } from "@/db/schema";
import { getVapidConfig } from "./vapid";

export type SendResult = "sent" | "gone" | "error";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

function toWebPushSub(sub: PushSubscriptionRecord): webpush.PushSubscription {
  return { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } };
}

// Envoie une notification. "gone" = abonnement mort (a purger), "error" = echec transitoire.
export async function sendPush(
  sub: PushSubscriptionRecord,
  payload: PushPayload,
): Promise<SendResult> {
  const config = getVapidConfig();
  if (!config) return "error";
  webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
  try {
    await webpush.sendNotification(toWebPushSub(sub), JSON.stringify(payload), {
      TTL: PUSH.TTL_S,
    });
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === PUSH.GONE_STATUS || status === PUSH.NOT_FOUND_STATUS) return "gone";
    return "error";
  }
}
