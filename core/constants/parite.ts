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

// Éditeur de programme personnel (L22) : ce que porte un créneau ou une journée neufs avant que l'utilisateur ne les règle.
export const EDITEUR_PROGRAMME = {
  SERIES_DEFAUT: 3,
  REPS_MIN_DEFAUT: 8,
  REPS_MAX_DEFAUT: 12,
  // Un exercice en secondes (gainage) : une tenue de 30 à 60 s.
  SECONDES_MIN_DEFAUT: 30,
  SECONDES_MAX_DEFAUT: 60,
  // Une case à cocher : une seule « série », sans répétitions (le schéma en exige au moins 1).
  CASE_A_COCHER: { SERIES: 1, REPS: 1 },
  // Racine de l'identifiant quand le nom ne donne aucun caractère utilisable (« !!! »).
  SLUG_REPLI: "sans-nom",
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
  LIMITES_COLLECTIONS: {
    SEANCES: 3_000,
    REPAS: 20_000,
    STOCK: 3_000,
    PESEES: 5_000,
    SEANCES_A_PROPOSER: 1_000,
  },
  // Le jeu « volume » pèse 740 Ko : 4 Mio, soit 5 fois plus, sous la limite de corps d'une fonction Vercel (4,5 Mo).
  TAILLE_MAX_OCTETS: 4 * 1024 * 1024,
} as const;

// Écriture de l'import : Postgres borne une requête à 65 535 paramètres, une série en porte 9 ; 1 000 lignes par insertion restent très en dessous.
export const IMPORT_CARNET_ECRITURE = {
  LOT_INSERTION: 1_000,
  // Aperçu : `POST /api/import/carnet?essai=1`.
  PARAM_ESSAI: "essai",
  VALEUR_ESSAI: "1",
} as const;

// Ce que devient un réglage du carnet (tour de bras, cible) à l'import : dit dans la réponse, jamais silencieux.
export const ISSUE_REGLAGE = {
  APPLIQUE: "applique",
  DEJA_RENSEIGNE: "deja-renseigne",
  NON_DEMANDE: "non-demande",
  ABSENT: "absent",
  HORS_BORNES: "hors-bornes",
} as const;

// Séances à proposer (ADR-0005 § 7) : le geste se cherche sur YouTube (carnet, calculs-seances.js:5).
export const PROPOSITIONS = {
  RECHERCHE_VIDEO: "https://www.youtube.com/results?search_query=",
} as const;

// Écrans des séances à proposer (Repères) : routes, paramètres d'URL, pagination côté serveur.
export const PROPOSITIONS_ECRAN = {
  ROUTE_LISTE: "/reperes/seances",
  ROUTE_IMPORT: "/settings/import",
  PARAM_RECHERCHE: "q",
  PARAM_AFFICHEES: "n",
  RECHERCHE_MAX: 120,
  PAGE: 20,
  AFFICHEES_MAX: 5000,
  SEUIL_PLURIEL: 2,
  // Position du repère sur le rail d'une ligne du conseil (0 = bas de la fourchette, 1 = haut).
  REPERES_FOURCHETTE: [0.12, 0.36, 0.9],
  // Feuille imprimable (L19) : page de la version imprimable, nom de fichier sans titre lisible, chiffres du numéro d'exercice.
  SOUS_ROUTE_IMPRIMER: "imprimer",
  NOM_FICHIER_DEFAUT: "seance",
  CHIFFRES_NUMERO: 2,
} as const;

// Écran d'import du carnet (L17) : l'appel, les pages à rejoindre pour un prérequis, les clés d'un export lisible.
export const IMPORT_ECRAN = {
  ROUTE: "/settings/import",
  ENDPOINT: "/api/import/carnet",
  ROUTE_CONSENTEMENT: "/onboarding/consent",
  ROUTE_PROFIL: "/onboarding/profil",
  ROUTE_PROGRAMME: "/seance/programme",
  ROUTE_CONNEXION: "/login",
  // Un export du carnet porte au moins l'une de ces clés (donnees.js:121-124).
  CLES_EXPORT: ["logs", "plan", "meals", "stock", "settings", "weights", "programmes", "seances_externes"],
  OCTETS_PAR_KIO: 1024,
  SEUIL_PLURIEL: 2,
  // Statuts de la route qui demandent un geste précis plutôt qu'un message.
  STATUT: { NON_CONNECTE: 401, SANS_CONSENTEMENT: 403, SANS_PROFIL: 409 },
} as const;

// Écriture validée d'une séance à proposer (import, connecteur) : bornes des textes et des listes.
export const PROPOSITION_ECRITURE = {
  ID_MAX: 64,
  TITRE_MAX: 120,
  TEXTE_MAX: 600,
  LIGNES_MAX: 60,
  BLOCS_MAX: 30,
  EXERCICES_MAX: 40,
} as const;

// Conversion de l'export du carnet en lignes prêtes à écrire (lib/import/carnet).
export const IMPORT_CARNET_CONVERSION = {
  PROGRAMME_NOM: "Carnet muscu",
  PROGRAMME_DESCRIPTION: "Programme repris du carnet muscu à l'import.",
  // Séance sans heure de début notée : midi, heure de Paris.
  HEURE_SEANCE_DEFAUT: 12,
  // Séance sans heure de fin : une série toutes les deux minutes à partir du début.
  PAS_SERIE_S: 120,
  // Case cochée du carnet (échauffement, cardio) : une série à 0 × 0, une seule à cocher.
  SERIES_CASE_COCHEE: 1,
  REPS_CASE_COCHEE: 1,
  // Repas sans créneau lisible ni heure : le milieu de journée.
  REPAS_DEFAUT: "midi",
  NOM_REPAS_DEFAUT: "Repas",
  // Le carnet compte les jours de semaine de 0 (dimanche) à 6 ; HaltèrEgo de 1 (lundi) à 7 (dimanche).
  DIMANCHE_CARNET: 0,
  SAMEDI_CARNET: 6,
  // Date ISO « AAAA-MM-JJ » ; heure et minutes sur deux chiffres ; version 5 des UUID (RFC 4122 § 4.3).
  LONGUEUR_DATE_ISO: 10,
  CHIFFRES_HEURE: 2,
  UUID_VERSION_5: 0x50,
  CRENEAUX_REPAS: { "Petit-déj": "matin", Midi: "midi", Collation: "collation", Soir: "soir" },
  MS_PAR_S: 1000,
} as const;

// Écran des études et repères (L23) : routes des écrans où se règlent les valeurs de « Pour toi », préfixe des ancres
// des sources, décimales des rapports en g/kg.
export const ETUDES_ECRAN = {
  ROUTE: "/reperes",
  ROUTE_PROFIL: "/profil",
  ROUTE_PROGRAMME: "/seance/programme",
  ROUTE_SEANCE: "/seance",
  PREFIXE_ANCRE_SOURCE: "source-",
  DECIMALES_G_PAR_KG: 1,
  DECIMALES_POIDS_KG: 1,
  SEUIL_PLURIEL: 2,
} as const;
