import type { Activite, Objectif, Sexe } from "./types";

// Libellés affichés (onboarding, réglages, formules).

export const LIBELLE_SEXE: Record<Sexe, string> = { homme: "Homme", femme: "Femme" };

export const LIBELLE_ACTIVITE: Record<Activite, { nom: string; detail: string }> = {
  sedentaire: { nom: "Sédentaire", detail: "bureau, peu de marche, pas de sport" },
  legere: { nom: "Légère", detail: "1 à 3 séances par semaine" },
  moderee: { nom: "Modérée", detail: "3 à 5 séances par semaine" },
  elevee: { nom: "Élevée", detail: "6 à 7 séances par semaine" },
  intense: { nom: "Très élevée", detail: "2 séances par jour ou métier physique" },
};

export const LIBELLE_OBJECTIF: Record<Objectif, { nom: string; detail: string }> = {
  seche: { nom: "Sèche", detail: "perdre du gras en gardant le muscle" },
  maintien: { nom: "Maintien", detail: "garder le poids, progresser en force" },
  masse: { nom: "Prise de masse", detail: "prendre du muscle, peu de gras" },
};
