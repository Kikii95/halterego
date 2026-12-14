"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  defaireRepasProduitAction,
  ajouterProduitAction,
  modifierProduitAction,
  produitEnRepasAction,
  remettreProduitAction,
  retirerProduitAction,
} from "@/app/(app)/repas/stock/actions";
import { TOAST } from "@/core/constants";
import { LIBELLE_REPAS, type Repas } from "@/lib/foods";
import type { ProduitStock } from "@/lib/server/services/stock.service";
import type { ProduitEnvoye } from "./stock-ecran";

// Les écritures de l'écran Stock. Chaque écriture rafraîchit la page côté serveur (revalidatePath) : la liste affichée est toujours la vraie.

type Resultat = { ok: boolean; error?: string };

const reussir = (r: Resultat, succes: () => void) => (r.ok ? succes() : toast.error(r.error ?? "Échec"));

// `apres` : ce que l'écran referme quand l'écriture a réussi.
export function useEcrituresStock(jour: string, apres: { editionFermee: () => void; repasFerme: () => void }) {
  const [enCours, demarrer] = useTransition();

  const ajouter = (saisie: ProduitEnvoye) =>
    demarrer(async () => {
      reussir(await ajouterProduitAction({ id: crypto.randomUUID(), ...saisie }), () => {
        apres.editionFermee();
        toast.success(`${saisie.nom} ajouté au stock`);
      });
    });

  const modifier = (id: string, saisie: ProduitEnvoye) =>
    demarrer(async () => {
      reussir(await modifierProduitAction({ id, ...saisie }), () => {
        apres.editionFermee();
        toast.success(`${saisie.nom} modifié`);
      });
    });

  // Une ligne retirée se remet avec son identifiant : un double tap sur « Annuler » ne double rien (clé primaire).
  const remettre = (produit: ProduitStock) =>
    demarrer(async () => {
      const r = await remettreProduitAction(produit);
      toast(r.ok ? `${produit.nom} rétabli` : (r.error ?? "Échec"));
    });

  const retirer = (produit: ProduitStock) =>
    demarrer(async () => {
      const r = await retirerProduitAction(produit.id);
      if (!r.ok || !r.data) return void toast.error(r.error ?? "Échec");
      const retire = r.data;
      toast(`${retire.nom} retiré du stock`, { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: () => remettre(retire) } });
    });

  const defaire = (id: string) =>
    demarrer(async () => {
      const r = await defaireRepasProduitAction(id);
      toast(r.ok ? "Repas retiré du journal" : (r.error ?? "Échec"));
    });

  const faireUnRepas = (produit: ProduitStock, quantite: number, repas: Repas) =>
    demarrer(async () => {
      const id = crypto.randomUUID();
      reussir(await produitEnRepasAction({ id, produitId: produit.id, quantite, jour, repas }), () => {
        apres.repasFerme();
        toast(`${produit.nom} ajouté au repas : ${LIBELLE_REPAS[repas].toLowerCase()}`, {
          duration: TOAST.ANNULER_MS,
          action: { label: "Annuler", onClick: () => defaire(id) },
        });
      });
    });

  return { enCours, ajouter, modifier, retirer, faireUnRepas };
}
