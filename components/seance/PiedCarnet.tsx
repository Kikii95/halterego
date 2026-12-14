"use client";

import type { ReactNode } from "react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";

// Le pied du carnet : l'état d'envoi (la séance continue sans réseau) et la fin de séance.

interface PiedCarnetProps {
  enAttente: number;
  complete: boolean;
  // Les notes de séance, en tête du pied.
  notes: ReactNode;
  onTerminer: () => void;
}

export function PiedCarnet({ enAttente, complete, notes, onTerminer }: PiedCarnetProps) {
  const statut = enAttente > 0 ? `${enAttente} saisie${enAttente > 1 ? "s" : ""} en attente d'envoi` : "Enregistré";
  return (
    <footer className="carnet__pied">
      {notes}
      <p className={`libelle m-0 carnet__statut${enAttente > 0 ? " carnet__statut--attente" : ""}`} role="status">
        {statut}
      </p>
      {complete ? (
        <Button size="lg" className="carnet__terminer" onClick={onTerminer}>Terminer la séance</Button>
      ) : (
        <ConfirmDialog
          trigger={<Button variant="outline" size="lg" className="carnet__terminer">Terminer la séance</Button>}
          title="Terminer maintenant ?"
          description="Des séries prévues ne sont pas notées. Ce qui est noté est gardé ; la prochaine séance partira de là."
          confirmLabel="Terminer"
          onConfirm={onTerminer}
        />
      )}
    </footer>
  );
}
