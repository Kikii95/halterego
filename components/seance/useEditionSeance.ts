"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ecrireNotesSeance, modifierSerie, retirerSerie } from "@/lib/seance-client";
import type { ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";

// Modifier une séance passée : chaque geste part tout de suite vers le serveur (pas de file hors ligne : sans réseau, l'écran le dit
// et rien ne change). L'état local suit la réponse ; le détail relit le serveur à l'arrivée.

// Ce qu'on édite : une série existante (id), ou une nouvelle à la suite de l'exercice de cette position.
export interface CibleEdition {
  position: number;
  serieId: string | null;
}

export function useEditionSeance(seanceId: string, initiales: SerieCarnet[], notesInitiales: string) {
  const [series, setSeries] = useState(initiales);
  const [notes, setNotes] = useState(notesInitiales);
  const [cible, setCible] = useState<CibleEdition | null>(null);
  const [attente, setAttente] = useState(false);

  const valider = async (exercice: ExercicePlan, chargeKg: number, reps: number) => {
    if (!cible) return;
    const existante = series.find((s) => s.id === cible.serieId);
    const dePosition = series.filter((s) => s.position === exercice.position);
    const numero = existante?.numero ?? Math.max(0, ...dePosition.map((s) => s.numero)) + 1;
    const serie = { id: existante?.id ?? crypto.randomUUID(), exerciceId: exercice.exerciceId, position: exercice.position, numero, chargeKg, reps };
    setAttente(true);
    const r = await modifierSerie(seanceId, serie);
    setAttente(false);
    if (!r.ok) return void toast.error(r.erreur);
    const notee = { ...serie, faiteA: existante?.faiteA ?? new Date().toISOString() };
    setSeries((avant) => (existante ? avant.map((s) => (s.id === serie.id ? notee : s)) : [...avant, notee]));
    setCible(null);
  };

  const retirer = async (id: string) => {
    setAttente(true);
    const r = await retirerSerie(id);
    setAttente(false);
    if (!r.ok) return void toast.error(r.erreur);
    setSeries((avant) => avant.filter((s) => s.id !== id));
    setCible(null);
  };

  const envoyerNotes = async () => {
    const r = await ecrireNotesSeance(seanceId, notes);
    if (!r.ok) toast.error(r.erreur);
  };

  return { series, notes, noter: setNotes, cible, choisir: setCible, attente, valider, retirer, envoyerNotes };
}

export type EditionSeanceEtat = ReturnType<typeof useEditionSeance>;
