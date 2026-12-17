import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Version maison d'une journée : pose, remplacement rejoué, refus typés, lecture par programmeDuCompte.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { ecrireProgrammePerso, programmeDuCompte } = await import("@/lib/server/services/programmes.service");
const { ecrireVersionMaison } = await import("@/lib/server/services/version-maison.service");

const PROG = "perso-maison";
const salle = { exerciceId: "developpe-couche", series: 3, repsMin: 6, repsMax: 10 };
const programme = { id: PROG, nom: "Perso", description: "", seancesParSemaine: 2, jours: [{ jourId: "haut", nom: "Haut", creneaux: [salle] }, { jourId: "bas", nom: "Bas", creneaux: [salle] }] };
const pompes = { exerciceId: "pompes", series: 4, repsMin: 8, repsMax: 15 };
const dips = { exerciceId: "dips", series: 3, repsMin: 6, repsMax: 12 };
let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "maison-moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "maison-autre@example.com", passwordHash: "x" })).id;
  await ecrireProgrammePerso(moi, programme);
});

afterAll(async () => {
  await testDb.close();
});

describe("ecrireVersionMaison", () => {
  it("pose la version maison d'une journée, sans toucher aux autres ni à la salle", async () => {
    expect(await ecrireVersionMaison(moi, { programmeId: PROG, jourId: "haut", creneaux: [pompes, dips] })).toEqual({ programmeId: PROG, jourId: "haut", creneaux: 2, remplacee: false });
    const prog = await programmeDuCompte(moi, PROG);
    expect(prog?.jours.find((j) => j.id === "haut")?.maison?.map((c) => c.exerciceId)).toEqual(["pompes", "dips"]);
    expect(prog?.jours.find((j) => j.id === "haut")?.creneaux).toHaveLength(1);
    expect(prog?.jours.find((j) => j.id === "bas")?.maison ?? null).toBeNull();
  });

  it("rejoué, donne le même état ; avec d'autres créneaux, remplace", async () => {
    const entree = { programmeId: PROG, jourId: "haut", creneaux: [pompes, dips] };
    expect(await ecrireVersionMaison(moi, entree)).toMatchObject({ remplacee: true, creneaux: 2 });
    const avant = await programmeDuCompte(moi, PROG);
    await ecrireVersionMaison(moi, entree);
    expect(await programmeDuCompte(moi, PROG)).toEqual(avant);
    expect(await ecrireVersionMaison(moi, { ...entree, creneaux: [pompes] })).toMatchObject({ remplacee: true, creneaux: 1 });
    expect((await programmeDuCompte(moi, PROG))?.jours[0]?.maison).toHaveLength(1);
  });

  it("refuse un programme du code, un programme ou une journée absents, un exercice inconnu, une liste vide", async () => {
    await expect(ecrireVersionMaison(moi, { programmeId: "full-body-3", jourId: "a", creneaux: [pompes] })).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecrireVersionMaison(moi, { programmeId: "perso-absent", jourId: "haut", creneaux: [pompes] })).rejects.toMatchObject({ code: "not_found" });
    await expect(ecrireVersionMaison(moi, { programmeId: PROG, jourId: "nulle", creneaux: [pompes] })).rejects.toMatchObject({ code: "not_found" });
    await expect(ecrireVersionMaison(moi, { programmeId: PROG, jourId: "bas", creneaux: [{ ...pompes, exerciceId: "perso-inconnu" }] })).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecrireVersionMaison(moi, { programmeId: PROG, jourId: "bas", creneaux: [] })).rejects.toMatchObject({ code: "validation_error" });
    expect((await programmeDuCompte(moi, PROG))?.jours[1]?.maison ?? null).toBeNull();
  });

  it("ne touche jamais le programme d'un autre compte", async () => {
    await expect(ecrireVersionMaison(autre, { programmeId: PROG, jourId: "haut", creneaux: [pompes] })).rejects.toMatchObject({ code: "not_found" });
  });
});
