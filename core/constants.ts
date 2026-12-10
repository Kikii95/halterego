// Constantes domaine partagees (schema, services, UI). Zero magic number ailleurs.

export const APP = {
  NAME: "HaltèrEgo",
  SHORT_NAME: "HaltèrEgo",
  TAGLINE: "Ton coach muscu et calories, qui montre ses calculs.",
  DEFAULT_LOCALE: "fr",
  DEFAULT_TIMEZONE: "Europe/Paris",
} as const;

// Couleurs lues hors CSS (meta theme-color, manifest) : miroir de --sol (docs/direction-artistique.md § 3.2).
export const THEME = {
  FOND: "#0b0b0c",
} as const;

// Matériel de salle standard (fédération IPF) : barre olympique et disques calibrés, en kg.
export const MATERIEL = {
  BARRE_KG: 20,
  DISQUES_KG: [25, 20, 15, 10, 5, 2.5, 1.25],
} as const;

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
} as const;

// Journal alimentaire (lib/foods). Valeurs nutritionnelles pour 100 g.
export const JOURNAL = {
  RECHERCHE_MIN_CARACTERES: 2,
  RECHERCHE_RESULTATS_MAX: 30,
  RECHERCHE_DELAI_MS: 250,
  RECENTS_MAX: 12,
  RECENTS_LIGNES_LUES: 200,
  FAVORIS_MAX: 60,
  QUANTITE_DEFAUT_G: 100,
  QUANTITES_RAPIDES_G: [50, 100, 150, 200],
  QUANTITE_PAS_G: 10,
  QUANTITE_MAX_G: 3000,
  // 100 g de lipides purs = 900 kcal : rien ne peut dépasser.
  KCAL_100G_MAX: 900,
  MACRO_100G_MAX: 100,
  NOM_MAX: 120,
  // Saisie et navigation : jusqu'à un mois en arrière, jamais demain.
  JOURS_PASSES_MAX: 30,
  // Fin de chaque repas en minutes depuis minuit (heure locale) : le repas proposé par défaut.
  FIN_REPAS_MIN: { matin: 630, midi: 900, collation: 1080 },
  // Boost de classement : tes aliments avant ceux des bases publiques.
  BONUS_PERSO: 2,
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

// Open Food Facts : appelé par le serveur seulement, jamais à la frappe (10 recherches par minute et par IP).
export const OPEN_FOOD_FACTS = {
  URL_RECHERCHE: "https://search.openfoodfacts.org/search",
  USER_AGENT: "HalterEgo/0.4 (+https://halterego.vercel.app)",
  RESULTATS: 20,
  DELAI_MS: 6000,
  CACHE_JOURS: 7,
  KJ_PAR_KCAL: 4.184,
  TROP_DE_REQUETES: 429,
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
} as const;

// Programmes personnels (ADR-0005 § 1) : identifiants préfixés, jamais en collision avec ceux du code.
export const PROGRAMME_PERSO = {
  PREFIXE_PERSO: "perso-",
  PREFIXE_CARNET: "carnet-",
  // Une semaine d'entraînement : au plus une journée par jour de semaine.
  JOURS_MAX: 7,
  // Plus grande journée du carnet : 17 créneaux ; marge pour les supersets et les variantes.
  CRENEAUX_MAX: 40,
} as const;

// Planning : jour de semaine ISO, 1 = lundi … 7 = dimanche (ADR-0005 § 2).
export const PLANNING = {
  LUNDI: 1,
  DIMANCHE: 7,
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

// Repas libre (ADR-0005 § 4) : une ligne libre vaut 100 g d'elle-même, kcal et protéines = valeurs du repas.
export const REPAS_LIBRE = {
  QUANTITE_CONVENTION_G: 100,
} as const;

// Stock d'aliments (ADR-0005 § 5) : catégories et défaut du carnet (calculs-nutrition.js:93-94).
export const STOCK = {
  CATEGORIES: ["Protéines", "Féculents", "Fruits & légumes", "Produits laitiers", "Épicerie", "Snacks & boissons"],
  CATEGORIE_DEFAUT: "Épicerie",
  NOM_MAX: 120,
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

export const TIME = {
  SECONDS_PER_MINUTE: 60,
  MS_PER_SECOND: 1_000,
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  MS_PER_MINUTE: 60_000,
  MINUTES_PER_DAY: 1_440,
  DAYS_PER_WEEK: 7,
} as const;

// Passkeys (WebAuthn : Face ID / Touch ID / Windows Hello). Le defi vit dans un cookie signe court.
export const PASSKEY = {
  RP_NAME: "HaltèrEgo",
  CHALLENGE_TTL_MS: 2 * 60 * 1000,
  CHALLENGE_COOKIE: "halterego_passkey_challenge",
  MAX_PER_USER: 10,
  NAME_MAX_LEN: 60,
  TIMEOUT_MS: 60 * 1000,
} as const;

// Compte unique cree par lien de premiere connexion (ADR-0002).
export const ACCOUNT = {
  SETUP_TOKEN_BYTES: 32,
  SETUP_TTL_MS: 7 * 24 * 60 * 60 * 1000, // 7 jours
  PASSWORD_MIN_LEN: 8,
  PASSWORD_MAX_LEN: 200,
} as const;

export const AUTH = {
  BCRYPT_ROUNDS: 12,
  SESSION_MAX_AGE_S: 60 * 60 * 24 * 30, // 30 jours
  MAX_LOGIN_ATTEMPTS: 5,
  BASE_LOCK_MS: 60_000,
  MAX_LOCK_MS: 60 * 60 * 1000, // 1 h
  THROTTLE_WINDOW_MS: 15 * 60 * 1000, // 15 min
} as const;

export const DB = {
  MAX_CONNECTIONS_SERVERLESS: 3,
  MAX_CONNECTIONS_LOCAL: 10,
} as const;

// Web-push : DORMANT tant que les cles VAPID ne sont pas fournies (feature gatee).
export const PUSH = {
  // Codes HTTP renvoyes par un push service quand l'abonnement est mort → purge.
  GONE_STATUS: 410,
  NOT_FOUND_STATUS: 404,
  TTL_S: 6 * 60 * 60, // le rappel de pesee reste pertinent ~6 h
} as const;

// store_health_data = requis pour utiliser l'app (bloquant) ; les autres sont optionnels.
export const CONSENT_PURPOSES = [
  "store_health_data",
  "analytics",
  "push_reminders",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export const REQUIRED_CONSENT: ConsentPurpose = "store_health_data";

export const CONSENT_POLICY_VERSION = "2026-10-20";

// Connecteur MCP distant (ADR-0004) : jeton fixe en en-tete, seule son empreinte vit sur Vercel.
export const CONNECTEUR = {
  PREFIXE_JETON: "hego_mcp_",
  OCTETS_JETON: 32,
  EMPREINTE_HEX_LONGUEUR: 64,
  DUREE_MAX_S: 60,
  REPONSE_MAX_CARACTERES: 100_000,
  LIMITE_DEFAUT: 20,
  LIMITE_MAX: 50,
  FENETRE_MAX_JOURS: 31,
  CLE_MAX: 64,
  PLAGES_ANTHROPIC: ["160.79.104.0/21", "153.61.208.0/20"],
  REALM: "halterego",
  SCHEMA_AUTH: "Bearer",
  NOM_SERVEUR: "HaltèrEgo",
  STATUT_ACCEPTE: 200,
  STATUT_NON_AUTORISE: 401,
  STATUT_DESACTIVE: 503,
  IPV4_BITS: 32,
  IPV4_OCTETS: 4,
  OCTET_MAX: 255,
  OCTET_BITS: 8,
} as const;
