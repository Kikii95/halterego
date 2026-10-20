import { date, doublePrecision, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";
import { activiteEnum, objectifEnum, sexeEnum } from "./enums";

const tz = { withTimezone: true } as const;

// Point de départ du moteur nutrition : une ligne par compte. Donnée de santé (RGPD art. 9).
// Le poids est celui du calcul de départ ; les pesées quotidiennes arrivent en phase 4.
export const profil = pgTable("profil", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => userAccount.id, { onDelete: "cascade" }),
  sexe: sexeEnum("sexe").notNull(),
  naissance: date("naissance", { mode: "string" }).notNull(),
  tailleCm: doublePrecision("taille_cm").notNull(),
  poidsKg: doublePrecision("poids_kg").notNull(),
  masseGrassePct: doublePrecision("masse_grasse_pct"),
  activite: activiteEnum("activite").notNull(),
  objectif: objectifEnum("objectif").notNull(),
  rythmePctSemaine: doublePrecision("rythme_pct_semaine"),
  createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
});

export type ProfilRecord = typeof profil.$inferSelect;
export type NewProfil = typeof profil.$inferInsert;
