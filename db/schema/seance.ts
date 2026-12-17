import { boolean, doublePrecision, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

// Séances de musculation (phase 3). Données de santé (RGPD art. 9). Le catalogue d'exercices et les programmes
// vivent dans le code (lib/training) : ici on ne garde que leurs identifiants stables.

// Le programme suivi : une ligne par compte.
export const programmeActif = pgTable("programme_actif", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => userAccount.id, { onDelete: "cascade" }),
  programmeId: text("programme_id").notNull(),
  choisiA: timestamp("choisi_a", tz).notNull().defaultNow(),
});

// Une séance. L'id est tiré par le téléphone : une séance commencée hors ligne garde son identité au rejeu.
export const seance = pgTable(
  "seance",
  {
    id: uuid("id").primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    programmeId: text("programme_id").notNull(),
    jourId: text("jour_id").notNull(),
    debutA: timestamp("debut_a", tz).notNull(),
    finA: timestamp("fin_a", tz),
    notes: text("notes"),
    maison: boolean("maison").notNull().default(false),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [index("seance_account_debut_idx").on(t.accountId, t.debutA)],
);

// Une série notée. Id tiré par le téléphone : rejouer la même écriture ne crée jamais de doublon.
export const serie = pgTable(
  "serie",
  {
    id: uuid("id").primaryKey(),
    seanceId: uuid("seance_id")
      .notNull()
      .references(() => seance.id, { onDelete: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    exerciceId: text("exercice_id").notNull(),
    position: integer("position").notNull(),
    numero: integer("numero").notNull(),
    chargeKg: doublePrecision("charge_kg").notNull(),
    reps: integer("reps").notNull(),
    faiteA: timestamp("faite_a", tz).notNull(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("serie_seance_idx").on(t.seanceId),
    index("serie_account_exercice_idx").on(t.accountId, t.exerciceId, t.faiteA),
  ],
);

export type ProgrammeActifRecord = typeof programmeActif.$inferSelect;
export type SeanceRecord = typeof seance.$inferSelect;
export type NewSeance = typeof seance.$inferInsert;
export type SerieRecord = typeof serie.$inferSelect;
export type NewSerie = typeof serie.$inferInsert;
