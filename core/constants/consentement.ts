// store_health_data = requis pour utiliser l'app (bloquant) ; les autres sont optionnels.
export const CONSENT_PURPOSES = [
  "store_health_data",
  "analytics",
  "push_reminders",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export const REQUIRED_CONSENT: ConsentPurpose = "store_health_data";

export const CONSENT_POLICY_VERSION = "2026-10-20";
