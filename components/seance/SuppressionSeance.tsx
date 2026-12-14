"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { ENTRAINEMENT } from "@/core/constants";
import { restaurerSeance, supprimerSeance } from "@/lib/seance-client";
import type { PaquetSeance } from "@/lib/validation/seance";

// Supprimer une séance : on agit, puis « Annuler » en toast (jamais de confirmation avant). L'annulation réécrit la séance
// et ses séries depuis le paquet gardé ici le temps de l'annonce.

interface SuppressionSeanceProps {
  seanceId: string;
  nom: string;
  // Après la suppression : aller ailleurs (le détail n'existe plus), sinon rafraîchir la liste.
  apres?: string;
  compact?: boolean;
}

export function SuppressionSeance({ seanceId, nom, apres, compact }: SuppressionSeanceProps) {
  const router = useRouter();
  const [attente, setAttente] = useState(false);

  const annuler = async (paquet: PaquetSeance) => {
    const r = await restaurerSeance(paquet);
    if (!r.ok) toast.error(r.erreur);
    else toast.success("Séance rétablie");
    router.refresh();
  };

  const supprimer = async () => {
    setAttente(true);
    const r = await supprimerSeance(seanceId);
    setAttente(false);
    if (!r.ok) {
      toast.error(r.erreur);
      return;
    }
    toast(`Séance supprimée : ${nom}`, {
      duration: ENTRAINEMENT.ANNULER_SUPPRESSION_MS,
      action: { label: "Annuler", onClick: () => void annuler(r.resultat) },
    });
    if (apres) router.replace(apres);
    else router.refresh();
  };

  return (
    <Button variant="destructive" size={compact ? "icon" : "lg"} disabled={attente} onClick={() => void supprimer()} aria-label={compact ? `Supprimer la séance ${nom}` : undefined}>
      <Picto nom="corbeille" />
      {compact ? null : "Supprimer la séance"}
    </Button>
  );
}
