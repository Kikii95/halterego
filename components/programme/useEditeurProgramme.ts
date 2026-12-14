"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ENTRAINEMENT } from "@/core/constants";
import type { Exercice } from "@/lib/training";
import { deplacer, inserer, retirer } from "./editeur-ordre";
import { creneauNeuf, jourNeuf, type CreneauForme, type JourForme, type ProgrammeForme } from "./editeur-forme";
import { nomExercice } from "./libelles";

// L'état du formulaire et ses gestes. Retirer une journée ou un exercice agit tout de suite, puis « Annuler » (toast) le remet à son rang :
// jamais de confirmation avant. Les journées et créneaux se retrouvent par leur clé, que les déplacements ne changent pas.

const surJour = (f: ProgrammeForme, cle: string, travail: (j: JourForme) => JourForme): ProgrammeForme => ({
  ...f,
  jours: f.jours.map((j) => (j.cle === cle ? travail(j) : j)),
});

const avecCreneaux = (j: JourForme, creneaux: CreneauForme[]): JourForme => ({ ...j, creneaux });

export function useEditeurProgramme(initial: ProgrammeForme, exercices: readonly Exercice[]) {
  const [forme, setForme] = useState(initial);
  const annonce = (texte: string, annuler: () => void) =>
    toast(texte, { duration: ENTRAINEMENT.ANNULER_SUPPRESSION_MS, action: { label: "Annuler", onClick: annuler } });

  const majProgramme = (patch: Partial<Omit<ProgrammeForme, "jours">>) => setForme((f) => ({ ...f, ...patch }));
  const majJour = (cle: string, patch: Partial<Omit<JourForme, "creneaux">>) => setForme((f) => surJour(f, cle, (j) => ({ ...j, ...patch })));

  // Le rythme suit le nombre de journées tant qu'il lui était égal (une journée de plus = une séance de plus par semaine).
  const ajouterJour = () =>
    setForme((f) => {
      const suit = Number(f.seancesParSemaine) === f.jours.length;
      return { ...f, seancesParSemaine: suit ? String(f.jours.length + 1) : f.seancesParSemaine, jours: [...f.jours, jourNeuf()] };
    });

  const deplacerJour = (index: number, sens: -1 | 1) => setForme((f) => ({ ...f, jours: deplacer(f.jours, index, sens) }));

  const retirerJour = (index: number) => {
    const jour = forme.jours[index];
    if (!jour) return;
    setForme((f) => ({ ...f, jours: retirer(f.jours, index) }));
    annonce(`Journée retirée : ${jour.nom || `n° ${index + 1}`}`, () => setForme((f) => ({ ...f, jours: inserer(f.jours, index, jour) })));
  };

  const ajouterCreneau = (jourCle: string) => setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, [...j.creneaux, creneauNeuf()])));

  const majCreneau = (jourCle: string, creneauCle: string, patch: Partial<CreneauForme>) =>
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, j.creneaux.map((c) => (c.cle === creneauCle ? { ...c, ...patch } : c)))));

  const deplacerCreneau = (jourCle: string, index: number, sens: -1 | 1) =>
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, deplacer(j.creneaux, index, sens))));

  const retirerCreneau = (jourCle: string, index: number) => {
    const creneau = forme.jours.find((j) => j.cle === jourCle)?.creneaux[index];
    if (!creneau) return;
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, retirer(j.creneaux, index))));
    const nom = creneau.exerciceId ? nomExercice(exercices, creneau.exerciceId) : `n° ${index + 1}`;
    annonce(`Exercice retiré : ${nom}`, () => setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, inserer(j.creneaux, index, creneau)))));
  };

  return { forme, majProgramme, majJour, ajouterJour, deplacerJour, retirerJour, ajouterCreneau, majCreneau, deplacerCreneau, retirerCreneau };
}
