"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import { definirJourPlanning, retirerJourPlanning } from "@/lib/server/services/planning.service";
import { choisirProgramme } from "@/lib/server/services/seance-ecriture.service";

export async function choisirProgrammeAction(programmeId: string): Promise<ActionState> {
  const accountId = await requireAccountId();
  const result = await runAction(() => choisirProgramme(accountId, { programmeId }));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

// Une journée du programme pour ce jour de la semaine, ou le repos (jourId absent) ; chaque semaine.
export async function definirPlanningAction(saisie: { programmeId: string; jourSemaine: number; jourId: string | null }): Promise<ActionState> {
  const accountId = await requireAccountId();
  const { jourId, ...cle } = saisie;
  const result = await runAction(async () => void (jourId ? await definirJourPlanning(accountId, { ...cle, jourId }) : await retirerJourPlanning(accountId, cle)));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
