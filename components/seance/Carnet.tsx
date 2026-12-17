"use client";

import type { ReactNode } from "react";
import { useWakeLock } from "@/lib/use-wake-lock";
import { bilanSeance } from "@/lib/training";
import { seanceComplete } from "@/lib/training/carnet";
import { AvantSeance } from "./AvantSeance";
import { BilanFin } from "./BilanFin";
import { NotesSeance } from "./NotesSeance";
import { PiedCarnet } from "./PiedCarnet";
import { SeanceEnCours } from "./SeanceEnCours";
import { descriptionsDuPlan } from "./descriptions";
import { aUneVersionMaisonEtat } from "./lieu";
import { useCarnet, type InitCarnet } from "./useCarnet";
import { useRepos } from "./useRepos";

// Le carnet de séance : avant, pendant (série ou repos), après. Écran allumé tant que la séance dure.

interface CarnetProps {
  init: InitCarnet;
  titre: string;
  programmeNom: string;
  bande?: ReactNode;
}

export function Carnet({ init, titre, programmeNom, bande }: CarnetProps) {
  const c = useCarnet(init);
  const { etat } = c;
  useWakeLock(!!etat.seanceId && !etat.terminee);
  const restant = useRepos(etat.repos, c.finRepos);

  if (!etat.seanceId || !etat.debutA) {
    return (
      <AvantSeance
        titre={titre}
        programmeNom={programmeNom}
        dureeMin={c.liste.dureeMin}
        exercices={c.liste.exercices}
        lieu={{ programmeId: init.programmeId, maison: c.maison, disponible: aUneVersionMaisonEtat(init), figee: !!init.enCours, onChange: c.choisirLieu }}
        jour={{ date: init.date, aujourdHui: init.aujourdHui }}
        onCommencer={c.commencer}
        bande={bande}
      />
    );
  }
  if (etat.terminee) {
    const plan = descriptionsDuPlan(etat);
    const records = new Map(plan.exercices.map((e) => [e.exerciceId, e.recordE1rm ?? 0]));
    const bilan = bilanSeance(etat.debutA, null, etat.series, records);
    return <BilanFin bilan={plan.decrire(bilan)} titre={titre} notes={c.notes} enAttente={c.enAttente} />;
  }
  const pied = (
    <PiedCarnet
      enAttente={c.enAttente}
      complete={seanceComplete(etat)}
      notes={<NotesSeance valeur={c.notes} onChange={c.noter} onQuitter={c.envoyerNotes} />}
      onTerminer={c.terminer}
    />
  );
  return <SeanceEnCours c={c} restant={restant} pied={pied} maison={c.maison} />;
}
