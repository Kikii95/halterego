"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { validerBilanAction } from "@/app/(app)/bilan/actions";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { nombre } from "@/lib/nutrition";
import { proposerSemaineAllegee } from "@/lib/training";

// Valider le bilan : deux choix au plus, puis la nouvelle cible s'applique. La semaine allégée est cochée
// d'office quand un signal la propose (plateaux, fatigue, 10 semaines sans), décochable.

interface ValiderBilanProps {
  jour: string;
  kcal: number;
  // Cible réglée à la main : valider fige la dépense et la cible calculée, la cible de l'écran ne bouge pas.
  reglee?: boolean;
  plateaux: number;
  semainesSansAllegement: number;
  allegementEnCours: boolean;
}

export function ValiderBilan({ jour, kcal, reglee = false, plateaux, semainesSansAllegement, allegementEnCours }: ValiderBilanProps) {
  const [fatigue, setFatigue] = useState(false);
  const [refus, setRefus] = useState(false);
  const [enCours, demarrer] = useTransition();
  const proposition = proposerSemaineAllegee({ plateaux, fatigue, semainesSansAllegement });
  const proposable = proposition.proposee && !allegementEnCours;
  const allege = proposable && !refus;

  const valider = () =>
    demarrer(async () => {
      const r = await validerBilanAction({ jour, fatigue, semaineAllegee: allege });
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      toast.success(allege ? "Bilan appliqué, semaine allégée lancée" : "Bilan appliqué");
    });

  return (
    <div className="valider">
      <label className="valider__choix">
        <span>
          Je suis à plat cette semaine
          <span className="valider__aide">sommeil, courbatures qui traînent, envie absente</span>
        </span>
        <Switch checked={fatigue} onCheckedChange={setFatigue} aria-label="Fatigue déclarée" />
      </label>
      {proposable ? (
        <label className="valider__choix valider__choix--signal">
          <span>
            Semaine allégée, 7 jours
            <span className="valider__aide">séries divisées par deux, charges gardées · {proposition.raisons.join(" · ")}</span>
          </span>
          <Switch checked={allege} onCheckedChange={(v) => setRefus(!v)} aria-label="Semaine allégée" />
        </label>
      ) : null}
      <Button size="lg" className="min-h-touch w-full" disabled={enCours} onClick={valider}>
        {enCours ? "Application…" : reglee ? "Valider le bilan" : `Appliquer · ${nombre(kcal)} kcal par jour`}
      </Button>
    </div>
  );
}
