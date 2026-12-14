import { pgEnum } from "drizzle-orm/pg-core";

// Finalites RGPD : ensemble controle (une modif doit passer revue conformite).
export const consentPurposeEnum = pgEnum("consent_purpose", [
  "store_health_data",
  "analytics",
  "push_reminders",
  "claude_connector",
]);

// Profil nutrition (phase 2). Les valeurs sont les clés de lib/nutrition (NUTRITION.ACTIVITE, RYTHME_DEFAUT_PCT).
export const sexeEnum = pgEnum("sexe", ["homme", "femme"]);
export const activiteEnum = pgEnum("activite", ["sedentaire", "legere", "moderee", "elevee", "intense"]);
export const objectifEnum = pgEnum("objectif", ["seche", "maintien", "masse"]);

// Journal alimentaire (phase 4). Les valeurs sont celles de lib/foods (REPAS, SourceAliment).
export const repasEnum = pgEnum("repas", ["matin", "midi", "collation", "soir"]);
export const sourceAlimentEnum = pgEnum("source_aliment", ["ciqual", "off", "perso", "libre"]);
