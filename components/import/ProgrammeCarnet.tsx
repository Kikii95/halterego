"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IMPORT_CARNET, IMPORT_ECRAN } from "@/core/constants";
import { choisirProgrammeAction } from "@/app/(app)/seance/actions";

// Proposition faite une fois l'import fini : faire du programme du carnet le programme actif (le choix se défait depuis l'écran du programme).
export function ProgrammeCarnet() {
  const [actif, setActif] = useState(false);
  const [enCours, demarrer] = useTransition();

  const choisir = () =>
    demarrer(async () => {
      const r = await choisirProgrammeAction(IMPORT_CARNET.PROGRAMME_ID);
      if (!r.ok) return void toast.error(r.error ?? "Le programme n'a pas pu être activé.");
      setActif(true);
      toast.success("Programme du carnet activé.");
    });

  if (actif) {
    return (
      <p className="import-aide" role="status">
        Le programme du carnet est actif.{" "}
        <Link href={IMPORT_ECRAN.ROUTE_PROGRAMME} className="import-lien">Voir le programme</Link>
      </p>
    );
  }
  return (
    <div className="import-propose">
      <p className="import-aide">Ton carnet avait un programme : tu peux en faire celui des séances d'aujourd'hui. Le choix se change à tout moment depuis l'écran du programme.</p>
      <Button size="lg" className="import-bouton" disabled={enCours} onClick={choisir}>
        {enCours ? "Activation…" : "Utiliser le programme du carnet"}
      </Button>
    </div>
  );
}
