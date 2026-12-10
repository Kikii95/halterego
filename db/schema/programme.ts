import { boolean, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

const compte = () =>
  uuid("account_id")
    .notNull()
    .references(() => userAccount.id, { onDelete: "cascade" });

// Programmes personnels (ADR-0005 §1). Identifiants texte préfixés (`perso-…`, `carnet-…`) : ils ne croisent jamais ceux du code.
// Les documents jsonb sont validés par Zod à l'écriture et à la lecture, jamais ici.
export const exercicePerso = pgTable(
  "exercice_perso",
  {
    accountId: compte(),
    id: text("id").notNull(),
    nom: text("nom").notNull(),
    primaires: jsonb("primaires").$type<string[]>().notNull(),
    secondaires: jsonb("secondaires").$type<string[]>().notNull(),
    materiel: text("materiel").notNull(),
    polyarticulaire: boolean("polyarticulaire").notNull(),
    unite: text("unite").notNull().default("reps"),
    aCocher: boolean("a_cocher").notNull().default(false),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.id] })],
);

export const programmePerso = pgTable(
  "programme_perso",
  {
    accountId: compte(),
    id: text("id").notNull(),
    nom: text("nom").notNull(),
    description: text("description").notNull(),
    seancesParSemaine: integer("seances_par_semaine").notNull(),
    jours: jsonb("jours").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.id] })],
);

// Planning par programme : jour_semaine 1 = lundi … 7 = dimanche. Pas de ligne = repos.
export const planningJour = pgTable(
  "planning_jour",
  {
    accountId: compte(),
    programmeId: text("programme_id").notNull(),
    jourSemaine: smallint("jour_semaine").notNull(),
    jourId: text("jour_id").notNull(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.programmeId, t.jourSemaine] })],
);

export type ExercicePersoRecord = typeof exercicePerso.$inferSelect;
export type NewExercicePerso = typeof exercicePerso.$inferInsert;
export type ProgrammePersoRecord = typeof programmePerso.$inferSelect;
export type NewProgrammePerso = typeof programmePerso.$inferInsert;
export type PlanningJourRecord = typeof planningJour.$inferSelect;
export type NewPlanningJour = typeof planningJour.$inferInsert;
