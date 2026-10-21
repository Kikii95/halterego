"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import { validerBilan } from "@/lib/server/services/bilan.service";

// Valider le bilan du dimanche : la nouvelle cible s'applique partout (Aujourd'hui, Repas, Séance).
export async function validerBilanAction(saisie: { jour: string; fatigue: boolean; semaineAllegee: boolean }): Promise<ActionState> {
  const accountId = await requireAccountId();
  const r = await runAction(async () => void (await validerBilan(accountId, saisie)));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}
