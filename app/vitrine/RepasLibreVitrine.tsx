"use client";

import { AjoutLibre } from "@/components/repas/AjoutLibre";
import { LigneRepas } from "@/components/repas/LigneRepas";
import { LIGNE_LIBRE } from "./donnees-semaine";

// Le repas libre sur des données d'exemple : le formulaire d'ajout, la ligne libre au journal, le formulaire de correction.
// Les gestes ne font rien : la vitrine ne touche ni au serveur ni au journal.

const RIEN = () => undefined;

export function RepasLibreVitrine() {
  return (
    <div className="grid gap-6">
      <AjoutLibre repas="midi" onEnregistrer={RIEN} onAnnuler={RIEN} />
      <section className="surface groupe" aria-label="Ligne libre au journal">
        <LigneRepas
          ligne={LIGNE_LIBRE}
          kcalRepas={780}
          edition={false}
          onOuvrir={RIEN}
          onFermer={RIEN}
          gestes={{ onModifier: RIEN, onModifierLibre: RIEN, onSupprimer: RIEN }}
        />
      </section>
      <section className="surface groupe" aria-label="Correction d'une ligne libre">
        <AjoutLibre repas="midi" ligne={LIGNE_LIBRE} onEnregistrer={RIEN} onAnnuler={RIEN} onRetirer={RIEN} />
      </section>
    </div>
  );
}
