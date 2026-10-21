"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ajouterLigneAction,
  basculerFavoriAction,
  copierHierAction,
  modifierQuantiteAction,
  supprimerLigneAction,
} from "@/app/(app)/repas/actions";
import { quantiteParDefaut, type Aliment, type Repas } from "@/lib/foods";
import type { AlimentRecent, Journee } from "@/lib/server/services/journal.service";

// L'état de l'écran Repas : le repas où l'on ajoute, l'aliment choisi et sa quantité, et les écritures.
// Chaque écriture rafraîchit la page côté serveur (revalidatePath) : la journée affichée est toujours la vraie.

export interface Selection {
  aliment: Aliment;
  quantiteG: number;
}

const estRecent = (a: Aliment): a is AlimentRecent => "derniereQuantiteG" in a;

export function useJournal(journee: Journee, alimentInitial: Aliment | null) {
  const [repas, setRepas] = useState<Repas>(journee.repasPropose);
  const [selection, setSelection] = useState<Selection | null>(
    alimentInitial ? { aliment: alimentInitial, quantiteG: quantiteParDefaut(alimentInitial.portionG, null) } : null,
  );
  const [enCours, demarrer] = useTransition();

  const executer = (action: () => Promise<{ ok: boolean; error?: string }>, succes?: string) =>
    demarrer(async () => {
      const r = await action();
      if (!r.ok) toast.error(r.error ?? "Échec");
      else if (succes) toast.success(succes);
    });

  const choisir = (aliment: Aliment) => {
    const derniere = estRecent(aliment) ? aliment.derniereQuantiteG : null;
    setSelection({ aliment, quantiteG: quantiteParDefaut(aliment.portionG, derniere) });
  };

  const ajouter = () => {
    if (!selection) return;
    const { aliment, quantiteG } = selection;
    const saisie = { id: crypto.randomUUID(), jour: journee.jour, repas, source: aliment.source, ref: aliment.ref, quantiteG };
    setSelection(null);
    executer(() => ajouterLigneAction(saisie));
  };

  return {
    repas,
    setRepas,
    selection,
    setQuantite: (quantiteG: number) => setSelection((s) => (s ? { ...s, quantiteG } : s)),
    choisir,
    annuler: () => setSelection(null),
    ajouter,
    enCours,
    modifier: (id: string, quantiteG: number) => executer(() => modifierQuantiteAction(id, quantiteG)),
    supprimer: (id: string) => executer(() => supprimerLigneAction(id)),
    copierHier: (r: Repas | null) => executer(() => copierHierAction(journee.jour, r)),
    basculerFavori: (a: Aliment) => executer(() => basculerFavoriAction(a.source, a.ref)),
  };
}

export type Journal = ReturnType<typeof useJournal>;
