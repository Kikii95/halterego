"use client";

import { useState, useTransition } from "react";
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
import { quantiteParDefaut, type Aliment, type LigneJournal, type Repas } from "@/lib/foods";
import type { AlimentRecent, Journee } from "@/lib/server/services/journal.service";
import { estLibre, type RepasLibreEnvoye } from "./repas-libre";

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
  const [libre, setLibre] = useState(false);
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

  // Une ligne retirée se remet avec son identifiant : un double tap sur « Annuler » ne double rien (clé primaire).
  const remettre = (l: LigneJournal) =>
    estLibre(l)
      ? ajouterRepasLibreAction(l.id, journee.jour, { nom: l.nom, kcal: l.pour100.kcal, proteines: l.pour100.proteines, repas: l.repas })
      : ajouterLigneAction({ id: l.id, jour: journee.jour, repas: l.repas, source: l.source, ref: l.ref, quantiteG: l.quantiteG });

  const supprimer = (l: LigneJournal) =>
    demarrer(async () => {
      const r = await supprimerLigneAction(l.id);
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      toast(`${l.nom} retiré`, {
        action: { label: "Annuler", onClick: () => void executer(() => remettre(l)) },
      });
    });

  const ajouterLibre = (saisie: RepasLibreEnvoye) => {
    setLibre(false);
    setRepas(saisie.repas);
    executer(() => ajouterRepasLibreAction(crypto.randomUUID(), journee.jour, saisie));
  };

  return {
    libre,
    ouvrirLibre: () => setLibre(true),
    fermerLibre: () => setLibre(false),
    ajouterLibre,
    modifierLibre: (id: string, saisie: RepasLibreEnvoye) => executer(() => modifierRepasLibreAction(id, saisie)),
    repas,
    setRepas,
    selection,
    setQuantite: (quantiteG: number) => setSelection((s) => (s ? { ...s, quantiteG } : s)),
    choisir,
    annuler: () => setSelection(null),
    ajouter,
    enCours,
    modifier: (id: string, quantiteG: number) => executer(() => modifierQuantiteAction(id, quantiteG)),
    supprimer,
    copierHier: (r: Repas | null) => executer(() => copierHierAction(journee.jour, r)),
    basculerFavori: (a: Aliment) => executer(() => basculerFavoriAction(a.source, a.ref)),
  };
}

export type Journal = ReturnType<typeof useJournal>;
