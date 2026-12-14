// store_health_data = requis pour utiliser l'app (bloquant) ; les autres sont optionnels.
// claude_connector : envoi de donnees a Claude par le connecteur MCP (ADR-0004 § 6), desactive par defaut.
export const CONSENT_PURPOSES = [
  "store_health_data",
  "analytics",
  "push_reminders",
  "claude_connector",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export const REQUIRED_CONSENT: ConsentPurpose = "store_health_data";

export const CONSENT_POLICY_VERSION = "2026-12-14";

export const CONSENT_CONNECTEUR: ConsentPurpose = "claude_connector";

export const MESSAGE_CONSENTEMENT_REQUIS =
  "consentement requis : active-le dans Réglages > Confidentialité";

export const MESSAGE_CONSENTEMENT_SANTE_REQUIS =
  "consentement requis : active le stockage des données de santé dans Réglages > Confidentialité";
