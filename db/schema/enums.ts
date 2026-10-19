import { pgEnum } from "drizzle-orm/pg-core";

// Finalites RGPD : ensemble controle (une modif doit passer revue conformite).
export const consentPurposeEnum = pgEnum("consent_purpose", [
  "store_health_data",
  "analytics",
  "push_reminders",
]);
