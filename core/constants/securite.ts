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

// Web-push : DORMANT tant que les cles VAPID ne sont pas fournies (feature gatee).
export const PUSH = {
  // Codes HTTP renvoyes par un push service quand l'abonnement est mort → purge.
  GONE_STATUS: 410,
  NOT_FOUND_STATUS: 404,
  TTL_S: 6 * 60 * 60, // le rappel de pesee reste pertinent ~6 h
} as const;
