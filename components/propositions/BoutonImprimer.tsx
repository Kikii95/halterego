"use client";

import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";

// « Imprimer ou enregistrer en PDF » : la boîte d'impression du navigateur, qui propose l'enregistrement en PDF.
export function BoutonImprimer() {
  return (
    <Button type="button" size="lg" onClick={() => window.print()}>
      <Picto nom="telecharger" /> Imprimer ou enregistrer en PDF
    </Button>
  );
}
