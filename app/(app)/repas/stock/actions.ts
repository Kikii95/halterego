"use server";

import { revalidatePath } from "next/cache";
import { runAction, runActionWith, type ActionResult, type ActionState } from "@/lib/action-result";
import { requireAccountId } from "@/lib/server/current-user";
import * as journal from "@/lib/server/services/journal-ecriture.service";
import * as stock from "@/lib/server/services/stock.service";
import type { ProduitStock } from "@/lib/server/services/stock.service";

// Le stock d'aliments : chaque action délègue au service puis rafraîchit le stock, Repas et Aujourd'hui.

const rafraichir = <T extends ActionState>(r: T): T => {
  if (r.ok) revalidatePath("/", "layout");
  return r;
};

export async function ajouterProduitAction(saisie: unknown): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => stock.ajouterProduit(accountId, saisie)));
}

export async function modifierProduitAction(saisie: unknown): Promise<ActionResult<ProduitStock>> {
  const accountId = await requireAccountId();
  return rafraichir(await runActionWith(() => stock.modifierProduit(accountId, saisie)));
}

// Rend la ligne retirée : l'écran la garde pour « Annuler » (remettreProduitAction).
export async function retirerProduitAction(id: string): Promise<ActionResult<ProduitStock>> {
  const accountId = await requireAccountId();
  return rafraichir(await runActionWith(() => stock.retirerProduit(accountId, { id })));
}

export async function remettreProduitAction(produit: unknown): Promise<ActionResult<boolean>> {
  const accountId = await requireAccountId();
  return rafraichir(await runActionWith(() => stock.remettreProduit(accountId, produit)));
}

export async function produitEnRepasAction(saisie: unknown): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => stock.produitEnRepas(accountId, saisie)));
}

// « Annuler » d'un « En faire un repas » : la ligne du journal est retirée (même identifiant que celui de l'ajout).
export async function defaireRepasProduitAction(id: string): Promise<ActionState> {
  const accountId = await requireAccountId();
  return rafraichir(await runAction(() => journal.supprimerLigne(accountId, { id })));
}
