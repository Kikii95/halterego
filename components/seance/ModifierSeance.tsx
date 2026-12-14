"use client";

import { useRouter } from "next/navigation";
import type { Exercice, ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { PiedRattrapage } from "./PiedRattrapage";
import { SeanceEnCours } from "./SeanceEnCours";
import { useRattrapage } from "./useRattrapage";

// Rattraper une séance passée : le même écran que la séance en salle (étapes, séries prévues préremplies, supersets, zones,
// consignes), en mode rattrapage. Les gestes partent aussitôt vers le serveur ; le détail relu au retour montre le bilan à jour.

interface ModifierSeanceProps {
  seanceId: string;
  debutA: string;
  plan: { exercices: ExercicePlan[]; premierEnPlus: number; catalogue: Exercice[] };
  series: SerieCarnet[];
  notes: string;
  retour: string;
}

export function ModifierSeance({ seanceId, debutA, plan, series, notes, retour }: ModifierSeanceProps) {
  const router = useRouter();
  const r = useRattrapage({ seanceId, premierEnPlus: plan.premierEnPlus, debutA, exercices: plan.exercices, series, notes });
  const terminer = async () => {
    await r.envoyerNotes();
    router.push(retour);
    router.refresh();
  };
  const pied = (
    <PiedRattrapage
      catalogue={plan.catalogue}
      notes={{ valeur: r.notes, onChange: r.noter, onQuitter: () => void r.envoyerNotes() }}
      occupe={r.attente}
      retour={retour}
      onAjouterExercice={r.ajouterExercice}
      onTerminer={() => void terminer()}
    />
  );
  return <SeanceEnCours c={r} restant={0} pied={pied} rattrapage={{ premierEnPlus: plan.premierEnPlus, ajoutOuvert: r.ajoutOuvert, onAjouter: r.ouvrirAjout }} />;
}
