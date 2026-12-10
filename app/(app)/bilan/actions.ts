"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import { validerBilan } from "@/lib/server/services/bilan.service";
import { reglerCibleManuelle, reglerTourBras, revenirAuCalcul } from "@/lib/server/services/profil.service";

const rafraichir = (r: ActionState): ActionState => {
  if (r.ok) revalidatePath("/", "layout");
  return r;
};

// Valider le bilan du dimanche : la nouvelle cible s'applique partout (Aujourd'hui, Repas, Séance).
// Le réglage à la main n'est jamais touché ici : seule l'action « revenir au calcul » le retire.
export async function validerBilanAction(saisie: { jour: string; fatigue: boolean; semaineAllegee: boolean }): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(async () => void (await validerBilan(accountId, saisie))));
}

export interface CibleManuelleSaisie {
  kcalManuelle: number | null;
  proteinesManuellesG: number | null;
  bonusSeanceKcal: number | null;
}

export async function reglerCibleAction(saisie: CibleManuelleSaisie): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => reglerCibleManuelle(accountId, saisie)));
}

export async function revenirAuCalculAction(): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => revenirAuCalcul(accountId)));
}

export async function reglerTourBrasAction(tourBrasCm: number | null): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => reglerTourBras(accountId, { tourBrasCm })));
}
