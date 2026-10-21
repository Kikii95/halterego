import { boolean, date, doublePrecision, integer, jsonb, pgTable, primaryKey, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

// Le bilan du dimanche, figé tel qu'appliqué : la dépense retenue fait la cible des jours suivants.
// Donnée de santé (RGPD art. 9). Un bilan par compte et par dimanche.
export const bilan = pgTable(
  "bilan",
  {
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    jour: date("jour", { mode: "string" }).notNull(),
    tendanceKg: doublePrecision("tendance_kg"),
    depenseMesuree: integer("depense_mesuree"),
    depenseRetenue: integer("depense_retenue").notNull(),
    kcal: integer("kcal").notNull(),
    proteinesG: integer("proteines_g").notNull(),
    lipidesG: integer("lipides_g").notNull(),
    glucidesG: integer("glucides_g").notNull(),
    fatigue: boolean("fatigue").notNull().default(false),
    semaineAllegee: boolean("semaine_allegee").notNull().default(false),
    // Le calcul de la dépense et le bilan en clair, tels qu'affichés ce jour-là.
    etapes: jsonb("etapes").$type<{ nom: string; formule: string; resultat: string }[]>().notNull(),
    explication: jsonb("explication").$type<string[]>().notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.jour] })],
);

export type BilanRecord = typeof bilan.$inferSelect;
export type NewBilan = typeof bilan.$inferInsert;
