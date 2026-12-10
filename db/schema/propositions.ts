import { index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

// Séances à proposer (ADR-0005 §7) : documents écrits par l'import puis par le connecteur, lus de façon tolérante.
export const seanceAProposer = pgTable(
  "seance_a_proposer",
  {
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    titre: text("titre").notNull(),
    contenu: jsonb("contenu").notNull(),
    creeA: timestamp("cree_a", tz).notNull().defaultNow(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.id] }), index("seance_a_proposer_account_cree_idx").on(t.accountId, t.creeA)],
);

export type SeanceAProposerRecord = typeof seanceAProposer.$inferSelect;
export type NewSeanceAProposer = typeof seanceAProposer.$inferInsert;
