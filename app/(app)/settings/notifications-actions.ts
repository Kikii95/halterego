"use server";

import { headers } from "next/headers";
import { getAccountId } from "@/lib/server/current-user";
import { runAction, type ActionState } from "@/lib/action-result";
import { saveSubscription, removeSubscription } from "@/lib/server/services/push.service";

export async function subscribePushAction(subscription: unknown): Promise<ActionState> {
  const accountId = await getAccountId();
  if (!accountId) return { ok: false, error: "Session expiree" };
  const userAgent = (await headers()).get("user-agent");
  return runAction(async () => {
    await saveSubscription(accountId, subscription, userAgent);
  });
}

export async function unsubscribePushAction(endpoint: string): Promise<ActionState> {
  const accountId = await getAccountId();
  if (!accountId) return { ok: false, error: "Session expiree" };
  return runAction(async () => {
    await removeSubscription(endpoint);
  });
}
