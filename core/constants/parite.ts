// Programmes personnels (ADR-0005 § 1) : identifiants préfixés, jamais en collision avec ceux du code.
export const PROGRAMME_PERSO = {
  PREFIXE_PERSO: "perso-",
  PREFIXE_CARNET: "carnet-",
  // Une semaine d'entraînement : au plus une journée par jour de semaine.
  JOURS_MAX: 7,
  // Plus grande journée du carnet : 17 créneaux ; marge pour les supersets et les variantes.
  CRENEAUX_MAX: 40,
  // Bornes d'écriture validée (import, connecteur) : textes et nombres d'un programme ou d'un exercice personnel.
  ID_MAX: 64,
  NOM_MAX: 80,
  DESCRIPTION_MAX: 400,
  TEXTE_MAX: 300,
  LIEN_MAX: 500,
  ZONE_MAX: 60,
  EXERCICES_MAX: 500,
  // Fourchette d'un créneau : des secondes pour un gainage, jusqu'à dix minutes.
  REPS_MAX: 600,
  REPOS_MAX_S: 600,
} as const;

// Planning : jour de semaine ISO, 1 = lundi … 7 = dimanche (ADR-0005 § 2).
export const PLANNING = {
  LUNDI: 1,
  DIMANCHE: 7,
} as const;

// Import unique de l'export du carnet (ADR-0005 § 8). L'espace UUID est fixe : le changer romprait l'idempotence.
export const IMPORT_CARNET = {
  ESPACE_UUID: "145a2af4-70f5-4b97-b23c-4ed95b2d4fcb",
  PROGRAMME_ID: "carnet-programme",
  // Jeu « volume » du banc : 3 journées de 17 créneaux au plus.
  LIMITES_CRENEAUX: { JOURNEES_MAX: 14, PAR_JOURNEE_MAX: 40 },
  // Jeu « volume » : 300 séances, 1 825 repas, 300 produits, 450 pesées, 102 séances à proposer ; limites ~10 fois plus.
  LIMITES_COLLECTIONS: { SEANCES: 3_000, REPAS: 20_000, STOCK: 3_000, PESEES: 5_000, SEANCES_A_PROPOSER: 1_000 },
  // Le jeu « volume » pèse 740 Ko : 4 Mio, soit 5 fois plus, sous la limite de corps d'une fonction Vercel (4,5 Mo).
  TAILLE_MAX_OCTETS: 4 * 1024 * 1024,
} as const;

// Séances à proposer (ADR-0005 § 7) : le geste se cherche sur YouTube (carnet, calculs-seances.js:5).
export const PROPOSITIONS = {
  RECHERCHE_VIDEO: "https://www.youtube.com/results?search_query=",
} as const;
