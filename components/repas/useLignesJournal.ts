"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  ajouterLigneAction,
  ajouterRepasLibreAction,
  basculerFavoriAction,
  copierHierAction,
  modifierQuantiteAction,
  modifierRepasLibreAction,
  supprimerLigneAction,
} from "@/app/(app)/repas/actions";
import { TOAST } from "@/core/constants";
import type { Aliment, LigneJournal, Repas } from "@/lib/foods";
import { estLibre, type RepasLibreEnvoye } from "./repas-libre";

// Les écritures sur les lignes de la journée. Chaque écriture rafraîchit la page côté serveur (revalidatePath).

type Resultat = { ok: boolean; error?: string };

export function useLignesJournal(jour: string) {
  const [enCours, demarrer] = useTransition();

  const executer = (action: () => Promise<Resultat>, succes?: string) =>
    demarrer(async () => {
      const r = await action();
      if (!r.ok) toast.error(r.error ?? "Échec");
      else if (succes) toast.success(succes);
    });

  // Une ligne retirée se remet avec son identifiant : un double tap sur « Annuler » ne double rien (clé primaire).
  const remettre = (l: LigneJournal) =>
    estLibre(l)
      ? ajouterRepasLibreAction(l.id, jour, {
          nom: l.nom,
          kcal: l.pour100.kcal,
          proteines: l.pour100.proteines,
          glucides: l.inconnus?.glucides ? null : l.pour100.glucides,
          lipides: l.inconnus?.lipides ? null : l.pour100.lipides,
          repas: l.repas,
        })
      : ajouterLigneAction({ id: l.id, jour, repas: l.repas, source: l.source, ref: l.ref, quantiteG: l.quantiteG });

  const supprimer = (l: LigneJournal) =>
    demarrer(async () => {
      const r = await supprimerLigneAction(l.id);
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      toast(`${l.nom} retiré`, {
        duration: TOAST.ANNULER_MS,
        action: { label: "Annuler", onClick: () => void executer(() => remettre(l)) },
      });
    });

  return {
    enCours,
    executer,
    supprimer,
    ajouterLibre: (saisie: RepasLibreEnvoye) => executer(() => ajouterRepasLibreAction(crypto.randomUUID(), jour, saisie)),
    modifierLibre: (id: string, saisie: RepasLibreEnvoye) => executer(() => modifierRepasLibreAction(id, saisie)),
    modifier: (id: string, quantiteG: number) => executer(() => modifierQuantiteAction(id, quantiteG)),
    copierHier: (r: Repas | null) => executer(() => copierHierAction(jour, r)),
    basculerFavori: (a: Aliment) => executer(() => basculerFavoriAction(a.source, a.ref)),
  };
}
