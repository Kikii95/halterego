"use server";

import { revalidatePath } from "next/cache";
import { runAction, runActionWith, type ActionResult, type ActionState } from "@/lib/action-result";
import type { Aliment, Repas, SourceAliment } from "@/lib/foods";
import { requireAccountId } from "@/lib/server/current-user";
import { creerAlimentPerso, rechercherAliments, rechercherOpenFoodFacts } from "@/lib/server/services/aliments.service";
import * as journal from "@/lib/server/services/journal-ecriture.service";

// Le journal alimentaire et la pesée : chaque action délègue au service puis rafraîchit Aujourd'hui et Repas.

const rafraichir = <T extends ActionState>(r: T): T => {
  if (r.ok) revalidatePath("/", "layout");
  return r;
};

export async function rechercherAction(requete: string): Promise<ActionResult<Aliment[]>> {
  const accountId = await requireAccountId();
  return runActionWith(() => rechercherAliments(accountId, requete));
}

export async function rechercherOffAction(requete: string): Promise<ActionResult<Aliment[]>> {
  await requireAccountId();
  return runActionWith(() => rechercherOpenFoodFacts(requete));
}

export interface AjoutLigne {
  id: string;
  jour: string;
  repas: Repas;
  source: SourceAliment;
  ref: string;
  quantiteG: number;
}

export async function ajouterLigneAction(saisie: AjoutLigne): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.ajouterLigne(accountId, saisie)));
}

export async function modifierQuantiteAction(id: string, quantiteG: number): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.modifierQuantite(accountId, { id, quantiteG })));
}

export async function supprimerLigneAction(id: string): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.supprimerLigne(accountId, { id })));
}

export async function copierHierAction(jour: string, repas: Repas | null): Promise<ActionResult<number>> {
  const accountId = await requireAccountId();
  return rafraichir(await runActionWith(() => journal.copierHier(accountId, { jour, repas })));
}

export async function basculerFavoriAction(source: SourceAliment, ref: string): Promise<ActionResult<boolean>> {
  const accountId = await requireAccountId();
  return rafraichir(await runActionWith(() => journal.basculerFavori(accountId, { source, ref })));
}

export async function creerAlimentAction(saisie: unknown): Promise<ActionResult<Aliment>> {
  const accountId = await requireAccountId();
  return runActionWith(() => creerAlimentPerso(accountId, saisie));
}

export interface RepasLibreSaisie {
  nom: string;
  kcal: number;
  proteines: number;
  glucides: number | null;
  lipides: number | null;
  repas: Repas;
}

export async function ajouterRepasLibreAction(id: string, jour: string, repas: RepasLibreSaisie): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.ajouterRepasLibre(accountId, { id, jour, ...repas })));
}

export async function modifierRepasLibreAction(id: string, repas: RepasLibreSaisie): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.modifierRepasLibre(accountId, { id, ...repas })));
}

export async function enregistrerPeseeAction(jour: string, poidsKg: number): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.enregistrerPesee(accountId, { jour, poidsKg })));
}
