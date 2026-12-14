"use server";

import { revalidatePath } from "next/cache";
import { runAction, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import {
  choisirProgrammeActif,
  creerExercicePerso,
  creerProgrammePerso,
  mettreAJourExercicePerso,
  mettreAJourProgrammePerso,
  supprimerExercicePerso,
  supprimerProgrammePerso,
} from "@/lib/server/services/programmes-edition.service";
import type { ExercicePersoEntree, ProgrammePersoEntree } from "@/lib/validation/programme";

// Actions de l'éditeur de programme (L22). Chacune résout le compte, appelle UN service et rend { ok, error? } : les refus typés
// (programme actif, exercice utilisé, identifiant pris) arrivent en message lisible. Le contenu est revalidé après chaque succès.

async function muter(travail: (accountId: string) => Promise<void>): Promise<ActionState> {
  const accountId = await requireAccountId();
  const resultat = await runAction(() => travail(accountId));
  if (resultat.ok) revalidatePath("/", "layout");
  return resultat;
}

export async function creerProgrammePersoAction(programme: ProgrammePersoEntree): Promise<ActionState> {
  return muter((accountId) => creerProgrammePerso(accountId, programme));
}

export async function mettreAJourProgrammePersoAction(programme: ProgrammePersoEntree): Promise<ActionState> {
  return muter((accountId) => mettreAJourProgrammePerso(accountId, programme));
}

export async function supprimerProgrammePersoAction(id: string): Promise<ActionState> {
  return muter((accountId) => supprimerProgrammePerso(accountId, { id }));
}

export async function creerExercicePersoAction(exercice: ExercicePersoEntree): Promise<ActionState> {
  return muter((accountId) => creerExercicePerso(accountId, exercice));
}

export async function mettreAJourExercicePersoAction(exercice: ExercicePersoEntree): Promise<ActionState> {
  return muter((accountId) => mettreAJourExercicePerso(accountId, exercice));
}

export async function supprimerExercicePersoAction(id: string): Promise<ActionState> {
  return muter((accountId) => supprimerExercicePerso(accountId, { id }));
}

export async function choisirProgrammeActifAction(programmeId: string): Promise<ActionState> {
  return muter((accountId) => choisirProgrammeActif(accountId, programmeId));
}
