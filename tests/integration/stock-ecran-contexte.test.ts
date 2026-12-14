import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Où tombe « en faire un repas » : le jour du compte (son fuseau) et le repas de l'heure, puis la ligne écrite par le stock.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const ecriture = await import("@/lib/server/services/journal-ecriture.service");
const lecture = await import("@/lib/server/services/journal.service");
const stock = await import("@/lib/server/services/stock.service");

const id = (n: number) => `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, "0")}`;
let moi: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "stock-ecran@example.com", passwordHash: "x" })).id;
});

afterAll(async () => {
  await testDb.close();
});

describe("contexteRepasDuJour", () => {
  it("le matin à Paris : le jour du calendrier et le repas du matin", async () => {
    expect(await stock.contexteRepasDuJour(moi, new Date("2026-10-21T07:00:00Z"))).toEqual({ jour: "2026-10-21", repasPropose: "matin" });
  });

  it("le soir, après minuit à Paris : le jour suivant du fuseau, pas celui d'UTC", async () => {
    expect(await stock.contexteRepasDuJour(moi, new Date("2026-10-21T22:30:00Z"))).toEqual({ jour: "2026-10-22", repasPropose: "matin" });
    expect(await stock.contexteRepasDuJour(moi, new Date("2026-10-21T19:00:00Z"))).toEqual({ jour: "2026-10-21", repasPropose: "soir" });
  });
});

describe("du stock au journal, comme l'écran le fait", () => {
  it("le produit devient une ligne du jour proposé, et la défaire la retire", async () => {
    const maintenant = new Date("2026-10-21T10:30:00Z");
    const { jour, repasPropose } = await stock.contexteRepasDuJour(moi, maintenant);
    await stock.ajouterProduit(moi, { id: id(1), nom: "Skyr", quantite: "2 pots", categorie: "Produits laitiers", kcal: 60, proteines: 10.3, unite: null });
    await stock.produitEnRepas(moi, { id: id(2), produitId: id(1), quantite: 250, jour, repas: repasPropose }, maintenant);
    const avec = await lecture.getJournee(moi, jour, maintenant);
    expect(avec.lignes.find((l) => l.id === id(2))).toMatchObject({ nom: "Skyr · 250 g", repas: "midi", source: "libre" });
    await ecriture.supprimerLigne(moi, { id: id(2) });
    expect((await lecture.getJournee(moi, jour, maintenant)).lignes.some((l) => l.id === id(2))).toBe(false);
  });
});
