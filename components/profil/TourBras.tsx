"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { reglerTourBrasAction } from "@/app/(app)/bilan/actions";
import { Button } from "@/components/ui/button";
import { PROFIL } from "@/core/constants";
import { ChampReglage } from "./ChampReglage";
import { verifierTourBras } from "./reglage";

// Le tour de bras : une valeur, facultative, comme au carnet. Vide, il s'efface.

export function TourBras({ valeurCm }: { valeurCm: number | null }) {
  const [texte, setTexte] = useState(valeurCm == null ? "" : String(valeurCm).replace(".", ","));
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  const enregistrer = () => {
    const v = verifierTourBras(texte);
    if (!v.ok) return setErreur(v.erreur);
    setErreur(null);
    demarrer(async () => {
      const r = await reglerTourBrasAction(v.tourBrasCm);
      if (!r.ok) return void setErreur(r.error ?? "Échec de l'enregistrement");
      toast.success(v.tourBrasCm == null ? "Tour de bras effacé" : "Tour de bras enregistré");
    });
  };

  return (
    <form
      className="surface groupe"
      data-lueur
      aria-label="Tour de bras"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        enregistrer();
      }}
    >
      <div className="groupe__champs">
        <ChampReglage
          id="tour-bras"
          nom="Tour de bras"
          unite="cm"
          valeur={texte}
          aide={`Facultatif, de ${PROFIL.TOUR_BRAS_MIN_CM} à ${PROFIL.TOUR_BRAS_MAX_CM} cm. Vide, il s'efface.`}
          onChange={setTexte}
        />
      </div>
      {erreur ? <p className="champ__erreur" role="alert">{erreur}</p> : null}
      <Button type="submit" variant="outline" size="lg" className="justify-self-start" disabled={enCours}>
        Enregistrer
      </Button>
    </form>
  );
}
