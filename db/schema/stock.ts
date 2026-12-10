import { doublePrecision, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

// Inventaire d'aliments (ADR-0005 §5). kcal et protéines pour 100 g, ou par unité si `unite` est posée.
export const produitStock = pgTable(
  "produit_stock",
  {
    id: uuid("id").primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    nom: text("nom").notNull(),
    quantite: text("quantite").notNull(),
    categorie: text("categorie").notNull(),
    kcal: doublePrecision("kcal").notNull(),
    proteines: doublePrecision("proteines").notNull(),
    unite: text("unite"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [index("produit_stock_account_idx").on(t.accountId, t.categorie)],
);

export type ProduitStockRecord = typeof produitStock.$inferSelect;
export type NewProduitStock = typeof produitStock.$inferInsert;
