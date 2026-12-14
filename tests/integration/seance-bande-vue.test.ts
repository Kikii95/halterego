import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// La vue de la semaine que lisent la bande (séance) et le planning (profil), sur un Postgres en mémoire.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const planning = await import("@/lib/server/services/planning.service");

// Mercredi 21/10/2026 : la semaine va du lundi 19 au dimanche 25.
const MAINTENANT = new Date("2026-10-21T10:00:00.000Z");
let moi: string;
let sans: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  sans = (await accountRepository.create({ email: "sans@example.com", passwordHash: "x" })).id;
  await ecriture.choisirProgramme(moi, { programmeId: "full-body-3" });
});

afterAll(async () => {
  await testDb.close();
});

describe("vue de la semaine", () => {
  it("sans programme actif : rien à planifier", async () => {
    expect(await planning.vueDeLaSemaine(sans, MAINTENANT)).toBeNull();
  });

  it("donne le programme, ses journées, aujourd'hui et sept jours au repos sans planning", async () => {
    const vue = await planning.vueDeLaSemaine(moi, MAINTENANT);
    expect(vue).toMatchObject({ programmeId: "full-body-3", aujourdHui: "2026-10-21" });
    expect(vue?.programmeNom).toBeTruthy();
    expect(vue?.jours.map((j) => j.id)).toEqual(["a", "b", "c"]);
    expect(vue?.bande.map((j) => j.etat)).toEqual(Array(7).fill("repos"));
  });

  it("reflète le planning réglé, et le retour au repos le défait", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 5, jourId: "c" });
    const vue = await planning.vueDeLaSemaine(moi, MAINTENANT);
    expect(vue?.bande[4]).toMatchObject({ jour: "2026-10-23", prevu: "c", etat: "prevue" });
    await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 5 });
    expect((await planning.vueDeLaSemaine(moi, MAINTENANT))?.bande[4]?.etat).toBe("repos");
  });
});
