"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { ConsentPurpose } from "@/core/constants";
import { getAccountId } from "@/lib/server/current-user";
import { signOut } from "@/lib/auth";
import { runAction, type ActionState } from "@/lib/action-result";
import { setConsent } from "@/lib/server/services/consent.service";
import { deleteAccount, wipeUserData } from "@/lib/server/services/erasure.service";

export async function setConsentAction(
  purpose: ConsentPurpose,
  granted: boolean,
): Promise<ActionState> {
  const accountId = await getAccountId();
  if (!accountId) return { ok: false, error: "Session expiree" };
  const h = await headers();
  const result = await runAction(async () => {
    await setConsent(accountId, purpose, granted, {
      ip: h.get("x-forwarded-for"),
      userAgent: h.get("user-agent"),
    });
  });
  if (result.ok) {
    revalidatePath("/settings/privacy");
    revalidatePath("/");
  }
  return result;
}

export async function wipeDataAction(): Promise<ActionState> {
  const accountId = await getAccountId();
  if (!accountId) return { ok: false, error: "Session expiree" };
  const result = await runAction(async () => {
    await wipeUserData(accountId);
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deleteAccountAction(): Promise<ActionState> {
  const accountId = await getAccountId();
  if (!accountId) return { ok: false, error: "Session expiree" };
  await deleteAccount(accountId);
  await signOut({ redirectTo: "/login" });
  return { ok: true };
}
