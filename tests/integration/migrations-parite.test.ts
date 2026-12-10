import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import { ligneRepas, planningJour, profil, seance, userAccount } from "@/db/schema";
import { makeTestDb, type TestDb } from "../helpers/test-db";

// Migrations 0005 (valeur d'énum) et 0006 (tables, colonnes, CHECK) rejouées sur PGlite par makeTestDb.
const LIBRE = "libre";
const QUANTITE_LIBRE_G = 100;
const id = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;

let ctx: TestDb;
let db: DB;
let compte: string;

beforeAll(async () => {
  ctx = await makeTestDb();
  db = ctx.db;
  const [a] = await db.insert(userAccount).values({ email: "parite@example.test" }).returning({ id: userAccount.id });
  compte = a!.id;
});
afterAll(async () => ctx.close());

const ligne = (n: number, quantiteG: number, source: "libre" | "ciqual" = LIBRE) => ({
  id: id(n),
  accountId: compte,
  jour: "2026-12-10",
  repas: "midi" as const,
  source,
  ref: source,
  nom: "Repas du midi",
  quantiteG,
  kcal: 650,
  proteines: 40,
});

describe("repas libre", () => {
  it("accepte une ligne libre de 100 g sans glucides ni lipides, laissés nuls", async () => {
    await db.insert(ligneRepas).values(ligne(1, QUANTITE_LIBRE_G));
    const [l] = await db.select().from(ligneRepas).where(eq(ligneRepas.id, id(1)));
    expect(l).toMatchObject({ source: LIBRE, quantiteG: QUANTITE_LIBRE_G, glucides: null, lipides: null });
  });

  it("refuse une ligne libre dont la quantité n'est pas 100 g", async () => {
    await expect(db.insert(ligneRepas).values(ligne(2, 150))).rejects.toThrow();
    expect(await db.select().from(ligneRepas).where(eq(ligneRepas.id, id(2)))).toHaveLength(0);
  });

  it("laisse les autres sources libres de leur quantité", async () => {
    await db.insert(ligneRepas).values({ ...ligne(3, 150, "ciqual"), glucides: 10, lipides: 5 });
    const [l] = await db.select().from(ligneRepas).where(eq(ligneRepas.id, id(3)));
    expect(l).toMatchObject({ quantiteG: 150, glucides: 10, lipides: 5 });
  });
});

describe("colonnes et tables de la parité", () => {
  it("garde nulles les colonnes ajoutées à seance et à profil", async () => {
    const [s] = await db
      .insert(seance)
      .values({ id: id(10), accountId: compte, programmeId: "perso-x", jourId: "j1", debutA: new Date("2026-12-10T10:00:00Z") })
      .returning();
    expect(s?.notes).toBeNull();
    const [p] = await db
      .insert(profil)
      .values({ accountId: compte, sexe: "homme", naissance: "1990-01-01", tailleCm: 180, poidsKg: 80, activite: "moderee", objectif: "maintien" })
      .returning();
    expect(p).toMatchObject({ kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null, tourBrasCm: null });
  });

  it("refuse un second jour planifié sur la même clé", async () => {
    const jour = { accountId: compte, programmeId: "perso-x", jourSemaine: 1, jourId: "j1" };
    await db.insert(planningJour).values(jour);
    await expect(db.insert(planningJour).values({ ...jour, jourId: "j2" })).rejects.toThrow();
  });
});
