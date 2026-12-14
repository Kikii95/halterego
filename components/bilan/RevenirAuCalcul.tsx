"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { reglerCibleAction, revenirAuCalculAction } from "@/app/(app)/bilan/actions";
import { Button } from "@/components/ui/button";
import { TOAST } from "@/core/constants";
import type { ReglageCible } from "@/lib/nutrition";

// Le seul geste qui retire la cible réglée à la main : la cible redevient celle du calcul. L'annulation, dans le toast,
// remet exactement le réglage d'avant (cible, protéines, bonus).

export function RevenirAuCalcul({ reglage }: { reglage: ReglageCible }) {
  const [enCours, demarrer] = useTransition();

  const remettre = async () => {
    const r = await reglerCibleAction(reglage);
    if (!r.ok) toast.error(r.error ?? "Échec");
  };

  const revenir = () =>
    demarrer(async () => {
      const r = await revenirAuCalculAction();
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      toast("Cible de nouveau calculée", { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: () => void remettre() } });
    });

  return (
    <Button type="button" variant="outline" size="lg" className="min-h-touch w-full" disabled={enCours} onClick={revenir}>
      Revenir au calcul
    </Button>
  );
}
