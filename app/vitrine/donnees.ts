// Données d'exemple de la vitrine (maquette codée de la DA, jamais servie en production).

export const SEANCE_EXEMPLE = {
  programme: "Séance B · haut du corps",
  exercice: "Développé couché",
  rang: "Exo 1 sur 5",
  reposRestantS: 90,
  reposTotalS: 150,
  prochaine: { charge: 82.5, reps: 8, numero: 3 },
  series: [
    { numero: 1, charge: 80, reps: 10, etat: "faite" },
    { numero: 2, charge: 82.5, reps: 8, etat: "faite" },
    { numero: 3, charge: 82.5, reps: 8, etat: "prochaine" },
    { numero: 4, charge: 82.5, reps: 8, etat: "a-faire" },
  ],
} as const;

export const CALCUL_EXEMPLE = {
  valeur: "3 064",
  lignes: [
    { nom: "Métabolisme de base", formule: "10 × 78,4 + 6,25 × 181 − 5 × 21 + 5", resultat: "1 815 kcal" },
    { nom: "Dépense du jour", formule: "1 815 × 1,55 (4 séances par semaine)", resultat: "2 814 kcal" },
    { nom: "Cible prise de masse sèche", formule: "2 814 + 250", resultat: "3 064 kcal" },
  ],
  source: "Mifflin MD et al., Am J Clin Nutr 1990;51:241-7.",
} as const;

export const MACROS_EXEMPLE = [
  { macro: "proteines", grammes: 158, cible: 158 },
  { macro: "glucides", grammes: 212, cible: 380 },
  { macro: "lipides", grammes: 48, cible: 85 },
] as const;
