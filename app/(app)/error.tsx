"use client";

import { AnneauMarque, CadranFond } from "@/components/signature/AnneauMarque";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

const PART_VIDE = 0.04;

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-signal">
      <CadranFond />
      <div className="page-signal__cadran">
        <AnneauMarque part={PART_VIDE}>
          <Picto nom="lampeEteinte" className="text-alerte" />
        </AnneauMarque>
      </div>
      <h1 className="titre-ecran">Page non chargée</h1>
      <p className="m-0 text-texte-2">Le serveur n&apos;a pas répondu. Réessaie dans un instant.</p>
      <Button onClick={reset} size="lg">Réessayer</Button>
    </div>
  );
}
