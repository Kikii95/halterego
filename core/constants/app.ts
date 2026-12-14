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

export const TIME = {
  SECONDS_PER_MINUTE: 60,
  MS_PER_SECOND: 1_000,
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  MS_PER_MINUTE: 60_000,
  MINUTES_PER_DAY: 1_440,
  DAYS_PER_WEEK: 7,
} as const;

export const DB = {
  MAX_CONNECTIONS_SERVERLESS: 3,
  MAX_CONNECTIONS_LOCAL: 10,
} as const;

// Un geste destructif reste annulable le temps de cette annonce (toast « Annuler »).
export const TOAST = {
  ANNULER_MS: 8000,
} as const;

// Champs de saisie multilignes : hauteur de départ, en lignes.
export const SAISIE_UI = {
  LIGNES_CHAMP_LONG: 2,
} as const;
