"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { definirPlanningAction } from "@/app/(app)/seance/actions";
import { TOAST } from "@/core/constants";
import { nomDeJournee, nomJourSemaine } from "@/lib/training";

// Le choix d'un jour de la semaine : repos, ou une journée du programme actif, chaque semaine. On agit tout de suite ;
// « Annuler » (toast) remet ce qui était prévu.

export interface JourneeOption {
  id: string;
  nom: string;
}

interface ChoixPlanningProps {
  programmeId: string;
  jourSemaine: number;
  prevu: string | null;
  journees: readonly JourneeOption[];
  legendeId: string;
}

export function ChoixPlanning({ programmeId, jourSemaine, prevu, journees, legendeId }: ChoixPlanningProps) {
  const [attente, demarrer] = useTransition();
  const options: { id: string | null; nom: string }[] = [{ id: null, nom: "Repos" }, ...journees];

  const regler = async (jourId: string | null) => {
    const r = await definirPlanningAction({ programmeId, jourSemaine, jourId });
    if (!r.ok) toast.error(r.error ?? "Échec de l'enregistrement");
    return r.ok;
  };

  const choisir = (jourId: string | null) => {
    if (jourId === prevu || attente) return;
    demarrer(async () => {
      if (!(await regler(jourId))) return;
      const quoi = nomDeJournee(journees, jourId) ?? "repos";
      toast(`${nomJourSemaine(jourSemaine)} : ${quoi}`, { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: () => void regler(prevu) } });
    });
  };

  return (
    <div role="group" aria-labelledby={legendeId} className="planning__choix" aria-busy={attente}>
      {options.map((o) => (
        <button key={o.id ?? "repos"} type="button" className="pastille-quantite planning__option" aria-pressed={(prevu ?? null) === o.id} disabled={attente} onClick={() => choisir(o.id)}>
          {o.nom}
        </button>
      ))}
    </div>
  );
}
