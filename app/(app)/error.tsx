"use client";

import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-signal">
      <Picto nom="lampeEteinte" className="size-10 text-alerte" />
      <h1 className="titre-ecran">Page non chargée</h1>
      <p className="m-0 text-texte-2">Le serveur n&apos;a pas répondu. Réessaie dans un instant.</p>
      <Button onClick={reset}>Réessayer</Button>
    </div>
  );
}
