import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Un repas libre n'est pas un aliment réutilisable : la recherche ne le propose pas comme récent.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { rechercherAliments } = await import("@/lib/server/services/aliments.service");

const JOUR = "2026-12-01";
const id = (n: number) => `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, "0")}`;
let moi: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "aliments-libre@example.com", passwordHash: "x" })).id;
  await journalRepository.ajouterRepasLibre({ id: id(1), accountId: moi, jour: JOUR, repas: "midi", nom: "Zorglub du chef", kcal: 800, proteines: 40, glucides: null, lipides: null });
  await journalRepository.ajouterLignes([
    { id: id(2), accountId: moi, jour: JOUR, repas: "midi", source: "perso", ref: id(9), nom: "Zorglub maison", quantiteG: 100, kcal: 100, proteines: 5, glucides: 10, lipides: 2 },
  ]);
});

afterAll(async () => {
  await testDb.close();
});

describe("rechercherAliments et repas libres", () => {
  it("ne propose pas un repas libre, mais garde les autres lignes notées", async () => {
    const noms = (await rechercherAliments(moi, "zorglub")).map((a) => a.nom);
    expect(noms).toContain("Zorglub maison");
    expect(noms).not.toContain("Zorglub du chef");
  });
});
