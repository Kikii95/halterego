import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { userAccount } from "./account";

const tz = { withTimezone: true } as const;

// Passkeys (WebAuthn) d'un compte : connexion par Face ID / Touch ID / Windows Hello, en plus
// du mot de passe. `id` = identifiant de credential (base64url), `publicKey` = cle COSE en base64url.
export const passkey = pgTable(
  "passkey",
  {
    id: text("id").primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    publicKey: text("public_key").notNull(),
    counter: integer("counter").notNull().default(0),
    transports: text("transports").notNull().default(""),
    name: text("name").notNull().default(""),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", tz),
  },
  (t) => [index("passkey_account_idx").on(t.accountId)],
);

export type PasskeyRecord = typeof passkey.$inferSelect;
export type NewPasskey = typeof passkey.$inferInsert;
