import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { consentPurposeEnum } from "./enums";

const tz = { withTimezone: true } as const;

export const userAccount = pgTable(
  "user_account",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    // Null tant que la premiere connexion n'a pas eu lieu (compte cree par lien, ADR-0002).
    passwordHash: text("password_hash"),
    setupTokenHash: text("setup_token_hash"),
    setupExpiresAt: timestamp("setup_expires_at", tz),
    displayName: text("display_name"),
    timezone: text("timezone").notNull().default("Europe/Paris"),
    emailVerifiedAt: timestamp("email_verified_at", tz),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_account_email_uq").on(sql`lower(${t.email})`)],
);

// Throttle de connexion (fenetre glissante + lockout progressif). Cle = email ou IP.
export const loginThrottle = pgTable("login_throttle", {
  identifier: varchar("identifier", { length: 200 }).primaryKey(),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", tz),
  windowStartedAt: timestamp("window_started_at", tz).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
});

// Consentement RGPD granulaire + retractable (une ligne active par finalite).
export const consentRecord = pgTable(
  "consent_record",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    purpose: consentPurposeEnum("purpose").notNull(),
    granted: boolean("granted").notNull(),
    version: text("version").notNull(),
    ip: varchar("ip", { length: 45 }),
    userAgent: text("user_agent"),
    grantedAt: timestamp("granted_at", tz).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", tz),
  },
  (t) => [
    uniqueIndex("consent_active_uq")
      .on(t.accountId, t.purpose)
      .where(sql`${t.revokedAt} is null`),
    index("consent_account_idx").on(t.accountId, t.purpose),
  ],
);

// Abonnement web-push (rappels coucher). Un endpoint = une installation.
export const pushSubscription = pgTable(
  "push_subscription",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: varchar("user_agent", { length: 300 }),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("push_endpoint_uq").on(t.endpoint),
    index("push_account_idx").on(t.accountId),
  ],
);

export type UserAccountRecord = typeof userAccount.$inferSelect;
export type NewUserAccount = typeof userAccount.$inferInsert;
export type LoginThrottleRecord = typeof loginThrottle.$inferSelect;
export type NewLoginThrottle = typeof loginThrottle.$inferInsert;
export type ConsentRecordRow = typeof consentRecord.$inferSelect;
export type NewConsentRecord = typeof consentRecord.$inferInsert;
export type PushSubscriptionRecord = typeof pushSubscription.$inferSelect;
export type NewPushSubscription = typeof pushSubscription.$inferInsert;
