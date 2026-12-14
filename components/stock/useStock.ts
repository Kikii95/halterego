"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  defaireRepasProduitAction,
  ajouterProduitAction,
  modifierProduitAction,
  produitEnRepasAction,
  remettreProduitAction,
  retirerProduitAction,
} from "@/app/(app)/repas/stock/actions";
import { STOCK_ECRAN } from "@/core/constants";
import type { ProduitStockRecord } from "@/db/schema";
import { LIBELLE_REPAS, type Repas } from "@/lib/foods";
import type { ProduitEnvoye } from "./stock-ecran";

// L'état de l'écran Stock : la recherche, le produit qu'on corrige ou dont on fait un repas, et les écritures.
// Chaque écriture rafraîchit la page côté serveur (revalidatePath) : la liste affichée est toujours la vraie.

export const NOUVEAU = "nouveau";

type Resultat = { ok: boolean; error?: string };

export function useStock(jour: string) {
  const [requete, setRequete] = useState("");
  const [edition, setEdition] = useState<string | null>(null);
  const [repasDe, setRepasDe] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  const reussir = (r: Resultat, succes: () => void) => (r.ok ? succes() : toast.error(r.error ?? "Échec"));

  const ouvrirEdition = (id: string) => {
    setRepasDe(null);
    setEdition(id);
  };
  const ouvrirRepas = (id: string) => {
    setEdition(null);
    setRepasDe(id);
  };

  const ajouter = (saisie: ProduitEnvoye) =>
    demarrer(async () => {
      reussir(await ajouterProduitAction({ id: crypto.randomUUID(), ...saisie }), () => {
        setEdition(null);
        toast.success(`${saisie.nom} ajouté au stock`);
      });
    });

  const modifier = (id: string, saisie: ProduitEnvoye) =>
    demarrer(async () => {
      reussir(await modifierProduitAction({ id, ...saisie }), () => {
        setEdition(null);
        toast.success(`${saisie.nom} modifié`);
      });
    });

  // Une ligne retirée se remet avec son identifiant : un double tap sur « Annuler » ne double rien (clé primaire).
  const remettre = (produit: ProduitStockRecord) =>
    demarrer(async () => {
      const r = await remettreProduitAction(produit);
      toast(r.ok ? `${produit.nom} rétabli` : (r.error ?? "Échec"));
    });

  const retirer = (produit: ProduitStockRecord) =>
    demarrer(async () => {
      const r = await retirerProduitAction(produit.id);
      if (!r.ok || !r.data) return void toast.error(r.error ?? "Échec");
      const retire = r.data;
      toast(`${retire.nom} retiré du stock`, { duration: STOCK_ECRAN.ANNULER_MS, action: { label: "Annuler", onClick: () => remettre(retire) } });
    });

  const defaire = (id: string) =>
    demarrer(async () => {
      const r = await defaireRepasProduitAction(id);
      toast(r.ok ? "Repas retiré du journal" : (r.error ?? "Échec"));
    });

  const faireUnRepas = (produit: ProduitStockRecord, quantite: number, repas: Repas) =>
    demarrer(async () => {
      const id = crypto.randomUUID();
      reussir(await produitEnRepasAction({ id, produitId: produit.id, quantite, jour, repas }), () => {
        setRepasDe(null);
        toast(`${produit.nom} ajouté au repas : ${LIBELLE_REPAS[repas].toLowerCase()}`, {
          duration: STOCK_ECRAN.ANNULER_MS,
          action: { label: "Annuler", onClick: () => defaire(id) },
        });
      });
    });

  return {
    requete,
    setRequete,
    edition,
    repasDe,
    enCours,
    ouvrirEdition,
    ouvrirRepas,
    fermer: () => {
      setEdition(null);
      setRepasDe(null);
    },
    ajouter,
    modifier,
    retirer,
    faireUnRepas,
  };
}

export type StockEtat = ReturnType<typeof useStock>;
