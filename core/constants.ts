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

export const TIME = {
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  MS_PER_MINUTE: 60_000,
  MINUTES_PER_DAY: 1_440,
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
