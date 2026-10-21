"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import { choisirProgramme } from "@/lib/server/services/seance-ecriture.service";

export async function choisirProgrammeAction(programmeId: string): Promise<ActionState> {
  const accountId = await requireAccountId();
  const result = await runAction(() => choisirProgramme(accountId, { programmeId }));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
