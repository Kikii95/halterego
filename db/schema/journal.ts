import { sql } from "drizzle-orm";
import { check, date, doublePrecision, index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { REPAS_LIBRE } from "@/core/constants";
import { userAccount } from "./account";
import { repasEnum, sourceAlimentEnum } from "./enums";

// Convention du repas libre : une ligne vaut 100 g d'elle-même (quantité dans core/constants.ts, source : valeur d'énum).
const SOURCE_LIBRE = REPAS_LIBRE.SOURCE;
const QUANTITE_LIBRE_G = REPAS_LIBRE.QUANTITE_CONVENTION_G;

const tz = { withTimezone: true } as const;

// Valeurs nutritionnelles pour 100 g, partagées par les aliments, les favoris et les lignes figées.
const pour100 = {
  kcal: doublePrecision("kcal").notNull(),
  proteines: doublePrecision("proteines").notNull(),
  glucides: doublePrecision("glucides").notNull(),
  lipides: doublePrecision("lipides").notNull(),
};

const compte = () =>
  uuid("account_id")
    .notNull()
    .references(() => userAccount.id, { onDelete: "cascade" });

// Tes aliments : recettes maison, produits absents des bases, corrections. Donnée personnelle.
export const alimentPerso = pgTable(
  "aliment_perso",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: compte(),
    nom: text("nom").notNull(),
    ...pour100,
    portionG: doublePrecision("portion_g"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [index("aliment_perso_account_idx").on(t.accountId)],
);

// Cache des produits Open Food Facts (données publiques, ODbL) : une ligne par code-barres.
export const alimentOff = pgTable("aliment_off", {
  code: text("code").primaryKey(),
  nom: text("nom").notNull(),
  marque: text("marque"),
  ...pour100,
  portionG: doublePrecision("portion_g"),
  majA: timestamp("maj_a", tz).notNull().defaultNow(),
});

// Cache des recherches Open Food Facts : la requête normalisée → les codes trouvés (10 recherches/min autorisées).
export const rechercheOff = pgTable("recherche_off", {
  requete: text("requete").primaryKey(),
  codes: jsonb("codes").$type<string[]>().notNull(),
  majA: timestamp("maj_a", tz).notNull().defaultNow(),
});

// Une ligne du journal. Id tiré par le téléphone (double tap = une seule ligne) ; l'aliment est figé à la saisie.
export const ligneRepas = pgTable(
  "ligne_repas",
  {
    id: uuid("id").primaryKey(),
    accountId: compte(),
    jour: date("jour", { mode: "string" }).notNull(),
    repas: repasEnum("repas").notNull(),
    source: sourceAlimentEnum("source").notNull(),
    ref: text("ref").notNull(),
    nom: text("nom").notNull(),
    quantiteG: doublePrecision("quantite_g").notNull(),
    kcal: pour100.kcal,
    proteines: pour100.proteines,
    // Nullables : un repas « libre » note kcal et protéines seulement (ADR-0005 §4).
    glucides: doublePrecision("glucides"),
    lipides: doublePrecision("lipides"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [
    index("ligne_repas_account_jour_idx").on(t.accountId, t.jour),
    index("ligne_repas_account_created_idx").on(t.accountId, t.createdAt),
    // Comparaison en texte : la valeur d'énum ajoutée par la 0005 ne sert pas dans la transaction qui la crée.
    check("ligne_repas_libre_100g", sql`${t.source}::text <> ${sql.raw(`'${SOURCE_LIBRE}'`)} OR ${t.quantiteG} = ${sql.raw(String(QUANTITE_LIBRE_G))}`),
  ],
);

export const favori = pgTable(
  "favori",
  {
    accountId: compte(),
    source: sourceAlimentEnum("source").notNull(),
    ref: text("ref").notNull(),
    nom: text("nom").notNull(),
    detail: text("detail"),
    ...pour100,
    portionG: doublePrecision("portion_g"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.source, t.ref] })],
);

// Une pesée par jour au plus (la dernière saisie du jour remplace). Facultative.
export const pesee = pgTable(
  "pesee",
  {
    accountId: compte(),
    jour: date("jour", { mode: "string" }).notNull(),
    poidsKg: doublePrecision("poids_kg").notNull(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.jour] })],
);

export type AlimentPersoRecord = typeof alimentPerso.$inferSelect;
export type AlimentOffRecord = typeof alimentOff.$inferSelect;
export type LigneRepasRecord = typeof ligneRepas.$inferSelect;
export type NewLigneRepas = typeof ligneRepas.$inferInsert;
export type FavoriRecord = typeof favori.$inferSelect;
export type PeseeRecord = typeof pesee.$inferSelect;
