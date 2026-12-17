// Matériel de salle standard (fédération IPF) : barre olympique et disques calibrés, en kg.
export const MATERIEL = {
  BARRE_KG: 20,
  DISQUES_KG: [25, 20, 15, 10, 5, 2.5, 1.25],
} as const;

// Moteur d'entraînement (lib/training). Chaque valeur vient d'une source citée dans le module qui l'utilise.
export const ENTRAINEMENT = {
  EPLEY_DIVISEUR: 30,
  E1RM_REPS_MAX: 12,
  // Pas de charge par matériel : le plus petit saut réaliste (barre : deux disques de 1,25 kg).
  INCREMENT_KG: { barre: 2.5, halteres: 2, machine: 5, poulie: 2.5, "poids-du-corps": 2.5, autre: 5 },
  INCREMENT_MACHINE_ISOLATION_KG: 2.5,
  REPOS_S: { LOURD: 180, POLYARTICULAIRE: 150, ISOLATION: 90 },
  REPS_LOURDES_MAX: 6,
  REPOS_AJOUT_S: 30,
  // Après la dernière série d'un exercice : au moins 90 s avant le suivant (carnet, calculs.js:6).
  REPOS_FIN_EXERCICE_S: 90,
  SERIE_EFFORT_S: 40,
  VOLUME_CIBLE_SERIES: { MIN: 10, MAX: 20 },
  PART_SERIE_INDIRECTE: 0.5,
  // Au-delà, une séance non terminée n'est plus « en cours » (oubli de la terminer).
  SEANCE_EN_COURS_MAX_H: 6,
  HISTORIQUE_SERIES_MAX: 500,
  HISTORIQUE_SEANCES_PAGE: 30,
  VIBRATION_FIN_REPOS_MS: 30,
  // Plateau (règle maison, réglable) : séances d'affilée sans gain de charge, de reps ni d'e1RM.
  PLATEAU_SEANCES: 3,
  // Séance allégée après un plateau : charge × 0,9 arrondie au pas, puis la double progression reprend.
  ALLEGEMENT_CHARGE: 0.9,
  // Une charge de travail sous 95 % de la précédente = nouveau départ (allègement ou reprise) : le plateau se recompte.
  NOUVEAU_DEPART_PART: 0.95,
  // Semaine allégée (Bell 2023) : volume divisé par deux, charges gardées, sur 7 jours.
  SEMAINE_ALLEGEE_JOURS: 7,
  SEMAINE_ALLEGEE_PART_SERIES: 0.5,
  SEMAINE_ALLEGEE_PLATEAUX_MIN: 2,
  // Limite de sécurité : une semaine allégée proposée d'office après 10 semaines d'entraînement sans.
  SEMAINE_ALLEGEE_MAX_SEMAINES: 10,
  // Un exercice en secondes avance par paliers de 5 s.
  PAS_DUREE_S: 5,
} as const;

// Version maison au poids du corps d'une journée (ADR-0006).
export const VERSION_MAISON = {
  LIBELLE: "À la maison",
  SUFFIXE_NOM: "maison",
  ETAPE_SANS_LEST: "sans lest : garde le haut de la fourchette ou prends la version plus dure de la consigne",
  COLONNE_EXPORT: "lieu",
} as const;

// Bornes de saisie d'une séance (validation des écritures hors ligne).
export const SAISIE_SEANCE = {
  CHARGE_MAX_KG: 500,
  REPS_MAX: 100,
  SERIES_MAX: 20,
  POSITION_MAX: 30,
  // Une saisie hors ligne peut arriver tard, jamais du futur (marge d'horloge du téléphone).
  RETARD_MAX_JOURS: 14,
  AVANCE_MAX_MS: 5 * 60 * 1000,
  NOTES_MAX_CARACTERES: 2000,
  // Une durée tenue (gainage, en secondes) est notée dans le champ des répétitions : 10 minutes au plus.
  DUREE_MAX_S: 600,
  // Séance d'un jour passé : la saisie remonte de RETARD_MAX_JOURS moins cette marge, pour qu'une file rejouée
  // un jour plus tard ne tombe pas hors de la plage acceptée (refus définitif, saisie perdue).
  JOUR_PASSE_MARGE_JOURS: 2,
  // Une séance supprimée puis restaurée : au plus toutes les positions, toutes les séries.
  PAQUET_SERIES_MAX: 600,
} as const;

// Suivi calculé des séances faites (L21). Repère de 10 à 20 séries par muscle et par semaine : ENTRAINEMENT.VOLUME_CIBLE_SERIES.
export const SUIVI_ENTRAINEMENT = {
  // Huit semaines affichées par défaut (carnet, suivi-progression.js:4), un an au plus.
  SEMAINES_DEFAUT: 8,
  SEMAINES_MAX: 52,
  // Garde-fou de lecture : séries relues pour les semaines demandées, et pour la progression d'un exercice.
  SERIES_SEMAINES_MAX: 20_000,
  SERIES_EXERCICE_MAX: 2_000,
  EXERCICES_NOTES_MAX: 500,
} as const;

// Écrans de suivi (L24) : échelles et pages, jamais de calcul de séances (c'est SUIVI_ENTRAINEMENT).
export const SUIVI_ECRAN = {
  // Choix de la durée de l'historique : huit semaines d'abord (carnet), puis un semestre, puis un an.
  SEMAINES_CHOIX: [8, 26, 52],
  // La jauge d'un muscle s'arrête au haut du repère majoré de moitié : la bande du repère reste au milieu du rail.
  ECHELLE_SERIES_FACTEUR: 1.5,
  // Lignes d'une progression montrées avant « Afficher toutes les séances » (carnet, suivi-progression.js:2).
  LIGNES_PROGRESSION: 10,
  // Écart sous lequel deux séances se valent (carnet, suivi-progression.js:19).
  ECART_NUL: 0.05,
  // Graduations d'un graphique : au plus quatre repères, sur des pas ronds ; l'air garde les points hors du cadre.
  GRADUATIONS_MAX: 4,
  PAS_RONDS: [1, 2, 5],
  AIR_RELATIF: 0.1,
  // Largeur d'une barre du graphique des repas, en part de son créneau.
  BARRE_PART: 0.7,
} as const;

// Rattraper une séance passée : ce qui n'était pas au programme (série en plus, exercice ajouté) se distingue par son étiquette.
export const RATTRAPAGE = {
  ZONE_EN_PLUS: "En plus",
  ETIQUETTE_EN_PLUS: "en plus",
} as const;
