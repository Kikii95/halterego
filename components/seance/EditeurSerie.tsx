"use client";

import { useState } from "react";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { PlanDeCharge } from "@/components/signature/PlanDeCharge";
import { Button } from "@/components/ui/button";
import { MinuterieDuree } from "./MinuterieDuree";
import { Pas } from "./Pas";
import { ENTRAINEMENT, RATTRAPAGE, SAISIE_SEANCE } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { LIBELLE_CHARGE, SOURCE_PROGRESSION, disquesParCote, type ExercicePlan } from "@/lib/training";

// La série en cours (HANDOFF « Séance — série en cours ») : charge et reps préremplies, réglées au pouce,
// « Valider la série » en bouton inverse. En correction, la même surface reprend une série déjà notée.

interface EditeurSerieProps {
  exercice: ExercicePlan;
  numero: number;
  initial: { chargeKg: number; reps: number };
  // Une série à noter, une série déjà notée qu'on corrige, ou une série en plus des séries prévues (rattrapage).
  mode: "serie" | "correction" | "en-plus";
  // Dans un superset, l'éditeur nomme l'exercice dont c'est le tour.
  nomme?: boolean;
  onValider: (chargeKg: number, reps: number) => void;
  onAnnuler: () => void;
}

export function EditeurSerie({ exercice, numero, initial, mode, nomme = false, onValider, onAnnuler }: EditeurSerieProps) {
  const [charge, setCharge] = useState(initial.chargeKg);
  const [reps, setReps] = useState(initial.reps);
  const barre = exercice.materiel === "barre";
  const { parCote } = disquesParCote(charge);
  const p = exercice.proposition;
  const duree = exercice.unite === "s";
  const correction = mode === "correction";
  const enPlus = mode === "en-plus";
  return (
    <section className={enPlus ? "surface editeur editeur--en-plus" : "surface editeur"} data-lueur aria-label={correction ? `Corriger la série ${numero}` : `Série ${numero}`}>
      <div className="editeur__tete">
        <span className="libelle">
          {nomme ? `${exercice.nom} · ` : ""}
          {correction ? `Correction · série ${numero}` : enPlus ? `${RATTRAPAGE.ETIQUETTE_EN_PLUS} · série ${numero}` : `Série ${numero} sur ${exercice.series}`}
        </span>
        <span className="libelle">{LIBELLE_CHARGE[exercice.materiel]}</span>
      </div>
      <div className="editeur__reglages">
        <Pas libelle="Charge" valeur={charge} pas={exercice.incrementKg} min={0} max={SAISIE_SEANCE.CHARGE_MAX_KG} unite="kg" onChange={setCharge} />
        {duree ? (
          <Pas libelle="Durée" valeur={reps} pas={ENTRAINEMENT.PAS_DUREE_S} min={0} max={SAISIE_SEANCE.DUREE_MAX_S} unite="s" onChange={setReps} />
        ) : (
          <Pas libelle="Reps" valeur={reps} pas={1} min={0} max={SAISIE_SEANCE.REPS_MAX} unite="reps" onChange={setReps} />
        )}
      </div>
      {duree ? <MinuterieDuree cibleS={reps} onMesure={setReps} /> : null}
      {barre ? (
        <>
          <PlanDeCharge charge={charge} />
          <p className="plan__legende">
            <span>Par côté</span>
            {parCote.length ? parCote.map((d, i) => <span key={`${d}-${i}`} className="chiffre">{nombre(d, 2)}</span>) : <span className="chiffre">barre seule</span>}
            {parCote.length ? <span>kg</span> : null}
          </p>
        </>
      ) : null}
      <div className="editeur__actions">
        {correction ? <Button variant="ghost" size="lg" onClick={onAnnuler}>Annuler</Button> : null}
        <Button size="lg" className="editeur__valider" onClick={() => onValider(charge, reps)}>
          {correction ? "Corriger la série" : "Valider la série"}
        </Button>
      </div>
      {correction ? null : (
        <CalculDeplie
          valeur={<span className="editeur__objectif">Objectif {duree ? `${p.repsCible} s` : `${p.chargeKg == null ? "" : `${nombre(p.chargeKg, 2)} kg × `}${p.repsCible}`}</span>}
          lignes={p.etapes}
          source={SOURCE_PROGRESSION}
        />
      )}
    </section>
  );
}
