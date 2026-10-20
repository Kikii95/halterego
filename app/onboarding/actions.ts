"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { requireAccountId } from "@/lib/server/current-user";
import { setConsentBatch, type ConsentState } from "@/lib/server/services/consent.service";
import { enregistrerProfil } from "@/lib/server/services/profil.service";
import { runAction, type ActionState } from "@/lib/action-result";

export async function saveConsentAction(state: ConsentState): Promise<ActionState> {
  const accountId = await requireAccountId();
  if (!state.store_health_data) {
    return {
      ok: false,
      error: "Le consentement au stockage des données de santé est requis pour utiliser l'application.",
    };
  }
  const h = await headers();
  const result = await runAction(async () => {
    await setConsentBatch(accountId, state, {
      ip: h.get("x-forwarded-for"),
      userAgent: h.get("user-agent"),
    });
  });
  if (result.ok) redirect("/onboarding/profil");
  return result;
}

// Calcul de départ : valide et enregistre le profil ; le client navigue ensuite.
export async function saveProfilAction(saisie: unknown): Promise<ActionState> {
  const accountId = await requireAccountId();
  return runAction(() => enregistrerProfil(accountId, saisie));
}
