"use client";

import { useReducer, useRef, useState } from "react";
import { toast } from "sonner";
import { ecrireNotesSeance, modifierSerie, retirerSerie } from "@/lib/seance-client";
import { planEnPlus, type Exercice, type ExercicePlan } from "@/lib/training";
import { carnet, etatInitial, serieAFaire, serieNotee, type SerieCarnet } from "@/lib/training/carnet";

// Rattraper une séance passée : le carnet de la salle (même machine à états), mais chaque geste part tout de suite vers le
// serveur, sans file hors ligne ni minuterie. Sans réseau, l'écran le dit et rien ne change.

export interface InitRattrapage {
  seanceId: string;
  debutA: string;
  exercices: ExercicePlan[];
  series: SerieCarnet[];
  notes: string;
}

export function useRattrapage(init: InitRattrapage) {
  const [etat, dispatch] = useReducer(carnet, init, (i) => etatInitial(i.exercices, { seanceId: i.seanceId, debutA: i.debutA, series: i.series }));
  const [notes, setNotes] = useState(init.notes);
  const [attente, setAttente] = useState(false);
  const [ajoutOuvert, setAjoutOuvert] = useState(false);
  const enCours = useRef(false);

  // Un geste à la fois : le second toucher pendant l'envoi est ignoré.
  const envoyer = async <T>(geste: () => Promise<{ ok: true; resultat: T } | { ok: false; erreur: string }>): Promise<boolean> => {
    if (enCours.current) return false;
    enCours.current = true;
    setAttente(true);
    const r = await geste();
    enCours.current = false;
    setAttente(false);
    if (!r.ok) toast.error(r.erreur);
    return r.ok;
  };

  const valider = async (chargeKg: number, reps: number) => {
    const prochaine = serieAFaire(etat);
    if (!prochaine) return;
    const serie = serieNotee(etat, prochaine, { id: crypto.randomUUID(), chargeKg, reps, faiteA: new Date().toISOString() });
    const { id, exerciceId, position, numero } = serie;
    if (!(await envoyer(() => modifierSerie(etat.seanceId ?? "", { id, exerciceId, position, numero, chargeKg, reps })))) return;
    dispatch({ type: "valider", serie, maintenant: Date.now() });
    setAjoutOuvert(false);
  };

  const supprimer = async (id: string) => {
    if (await envoyer(() => retirerSerie(id))) dispatch({ type: "supprimer", id });
  };

  // Les notes partent à part : quitter le champ en touchant « Valider » ne doit pas bloquer ce toucher.
  const envoyerNotes = async () => {
    const r = await ecrireNotesSeance(etat.seanceId ?? "", notes);
    if (!r.ok) toast.error(r.erreur);
  };

  return {
    etat,
    notes,
    attente,
    noter: setNotes,
    envoyerNotes,
    valider: (chargeKg: number, reps: number) => void valider(chargeKg, reps),
    supprimer: (id: string) => void supprimer(id),
    corriger: (id: string | null) => dispatch({ type: "corriger", id }),
    aller: (index: number) => {
      setAjoutOuvert(false);
      dispatch({ type: "aller", index });
    },
    basculerVariante: (position: number) => dispatch({ type: "variante", position }),
    allongerRepos: () => {},
    finRepos: () => {},
    ajoutOuvert,
    ouvrirAjout: () => setAjoutOuvert(true),
    ajouterExercice: (exercice: Exercice) => {
      dispatch({ type: "ajouterExercice", exercice: planEnPlus(exercice, etat.exercices.length) });
      setAjoutOuvert(true);
    },
  };
}

export type Rattrapage = ReturnType<typeof useRattrapage>;
