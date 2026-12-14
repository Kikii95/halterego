// Moteur nutrition (lib/nutrition). Chaque valeur vient d'une source citée dans le module qui l'utilise.
export const NUTRITION = {
  KCAL_PAR_KG_TISSU: 7700,
  JOURS_PAR_SEMAINE: 7,
  KCAL_PAR_G: { PROTEINES: 4, GLUCIDES: 4, LIPIDES: 9 },
  MIFFLIN: { POIDS: 10, TAILLE: 6.25, AGE: 5, HOMME: 5, FEMME: -161 },
  CUNNINGHAM: { BASE: 500, MASSE_MAIGRE: 22 },
  KATCH_MCARDLE: { BASE: 370, MASSE_MAIGRE: 21.6 },
  ACTIVITE: { sedentaire: 1.2, legere: 1.375, moderee: 1.55, elevee: 1.725, intense: 1.9 },
  RYTHME_DEFAUT_PCT: { seche: -0.75, maintien: 0, masse: 0.35 },
  RYTHME_MAX_PERTE_PCT: 1,
  RYTHME_MAX_PRISE_PCT: 0.5,
  RYTHMES_PROPOSES_PCT: { seche: [-0.5, -0.75, -1], maintien: [0], masse: [0.25, 0.35, 0.5] },
  PROTEINES_G_KG: { seche: 2.2, maintien: 1.8, masse: 1.8 },
  LIPIDES_PART_MIN: 0.25,
  LIPIDES_G_KG_MIN: 0.6,
  POURCENT: 100,
} as const;

// Bilan du dimanche (lib/nutrition/tendance, depense, bilan). Hypothèses annoncées comme telles dans l'app.
export const BILAN = {
  // Lissage de la pesée : moyenne mobile exponentielle, α = 0,1 (Walker, The Hacker's Diet, 1991).
  EMA_ALPHA: 0.1,
  // La dépense se mesure sur 2 à 8 semaines de données, jusqu'à la veille du bilan.
  FENETRE_MIN_JOURS: 14,
  FENETRE_MAX_JOURS: 56,
  PESEES_MIN_PAR_SEMAINE: 3,
  JOURS_NOTES_MIN_PAR_SEMAINE: 4,
  // Un jour compte comme noté s'il atteint 40 % de la cible : en dessous, il manque visiblement des repas.
  JOUR_NOTE_PART_MIN_CIBLE: 0.4,
  // Écart de dépense retenu d'un bilan à l'autre, plafonné (règle maison : la tendance réagit à l'eau et au sel).
  AJUSTEMENT_MAX_KCAL: 200,
  COURBE_JOURS: 56,
  // Pesées lues en plus avant la courbe : la moyenne mobile a besoin de quelques semaines pour se caler.
  CHAUFFE_JOURS: 30,
  HISTORIQUE: 8,
  DIMANCHE: 0,
} as const;

// Bornes de saisie du profil (validation et formulaire).
export const PROFIL = {
  AGE_MIN: 14,
  AGE_MAX: 90,
  POIDS_MIN_KG: 35,
  POIDS_MAX_KG: 250,
  TAILLE_MIN_CM: 130,
  TAILLE_MAX_CM: 230,
  MASSE_GRASSE_MIN_PCT: 3,
  MASSE_GRASSE_MAX_PCT: 60,
  TOUR_BRAS_MIN_CM: 15,
  TOUR_BRAS_MAX_CM: 80,
} as const;

// Cible réglée à la main (ADR-0005 § 3), dans les plafonds de sécurité de lib/nutrition/cibles.ts :
// 1 000 kcal = sous le métabolisme de base d'un adulte ; 8 000 kcal = au-dessus de la dépense du profil maximal
// (PROFIL : 250 kg, 230 cm, activité intense). Protéines : 1,8 g/kg à 35 kg, 2,2 g/kg à 250 kg (NUTRITION.PROTEINES_G_KG).
export const CIBLE_MANUELLE = {
  KCAL_MIN: 1000,
  KCAL_MAX: 8000,
  PROTEINES_MIN_G: 60,
  PROTEINES_MAX_G: 550,
  // Le carnet règle 200 kcal par défaut (donnees.js:8) ; le plafond laisse un jour de séance très lourd.
  BONUS_MIN_KCAL: 0,
  BONUS_MAX_KCAL: 1000,
} as const;

// Suivi des repas (L21) : sept derniers jours et mois civil, lus depuis les lignes du journal.
export const SUIVI_REPAS = {
  // Un mois civil : 31 jours de repères au plus, quelques dizaines de lignes par jour.
  LIGNES_LECTURE_MAX: 5_000,
  FORMAT_MOIS: /^\d{4}-(0[1-9]|1[0-2])$/,
  LONGUEUR_MOIS: 7,
  JOURS_MOIS_MAX: 31,
} as const;

// Le bloc du réglage manuel de la cible, sur l'écran Profil : l'accueil y renvoie par cette ancre.
const ID_REGLAGE_CIBLE = "cible-reglage";
export const REGLAGE_CIBLE = {
  ID: ID_REGLAGE_CIBLE,
  ROUTE: `/profil#${ID_REGLAGE_CIBLE}`,
} as const;
