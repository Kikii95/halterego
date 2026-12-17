"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TOAST } from "@/core/constants";
import type { Exercice } from "@/lib/training";
import { deplacer, inserer, retirer } from "./editeur-ordre";
import { creneauNeuf, jourNeuf, type CreneauForme, type JourForme, type Lieu, type ProgrammeForme } from "./editeur-forme";
import { nomExercice } from "./libelles";

// L'état du formulaire et ses gestes. Retirer une journée ou un exercice agit tout de suite, puis « Annuler » (toast) le remet à son rang :
// jamais de confirmation avant. Les journées et créneaux se retrouvent par leur clé, que les déplacements ne changent pas.

const surJour = (f: ProgrammeForme, cle: string, travail: (j: JourForme) => JourForme): ProgrammeForme => ({
  ...f,
  jours: f.jours.map((j) => (j.cle === cle ? travail(j) : j)),
});

export const listeDuLieu = (j: JourForme, lieu: Lieu): CreneauForme[] => (lieu === "maison" ? (j.maison ?? []) : j.creneaux);

const avecCreneaux = (j: JourForme, creneaux: CreneauForme[], lieu: Lieu = "salle"): JourForme =>
  lieu === "maison" ? { ...j, maison: creneaux } : { ...j, creneaux };

export function useEditeurProgramme(initial: ProgrammeForme, exercices: readonly Exercice[]) {
  const [forme, setForme] = useState(initial);
  const annonce = (texte: string, annuler: () => void) =>
    toast(texte, { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: annuler } });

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

  const ajouterCreneau = (jourCle: string, lieu: Lieu) =>
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, [...listeDuLieu(j, lieu), creneauNeuf()], lieu)));

  const majCreneau = (jourCle: string, lieu: Lieu, creneauCle: string, patch: Partial<CreneauForme>) =>
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, listeDuLieu(j, lieu).map((c) => (c.cle === creneauCle ? { ...c, ...patch } : c)), lieu)));

  const deplacerCreneau = (jourCle: string, lieu: Lieu, index: number, sens: -1 | 1) =>
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, deplacer(listeDuLieu(j, lieu), index, sens), lieu)));

  const retirerCreneau = (jourCle: string, lieu: Lieu, index: number) => {
    const creneau = listeDuLieu(forme.jours.find((j) => j.cle === jourCle) ?? jourNeuf(), lieu)[index];
    if (!creneau) return;
    setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, retirer(listeDuLieu(j, lieu), index), lieu)));
    const nom = creneau.exerciceId ? nomExercice(exercices, creneau.exerciceId) : `n° ${index + 1}`;
    annonce(`Exercice retiré : ${nom}`, () => setForme((f) => surJour(f, jourCle, (j) => avecCreneaux(j, inserer(listeDuLieu(j, lieu), index, creneau), lieu))));
  };

  const creerMaison = (jourCle: string) => setForme((f) => surJour(f, jourCle, (j) => ({ ...j, maison: j.maison ?? [] })));

  const retirerMaison = (jourCle: string) => {
    const maison = forme.jours.find((j) => j.cle === jourCle)?.maison;
    if (!maison) return;
    setForme((f) => surJour(f, jourCle, (j) => ({ ...j, maison: null })));
    annonce("Version maison retirée", () => setForme((f) => surJour(f, jourCle, (j) => ({ ...j, maison }))));
  };

  return { forme, majProgramme, majJour, ajouterJour, deplacerJour, retirerJour, ajouterCreneau, majCreneau, deplacerCreneau, retirerCreneau, creerMaison, retirerMaison };
}
