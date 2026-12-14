import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Modifier une séance TERMINÉE : corriger, ajouter, retirer une série, réécrire les notes, sans la borne de retard du carnet.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const edition = await import("@/lib/server/services/seance-edition.service");
const lecture = await import("@/lib/server/services/seance.service");
const { positionEnPlusSuivante } = await import("@/lib/training");

const MAINTENANT = new Date("2026-10-21T10:00:00.000Z");
// Bien au-delà de RETARD_MAX_JOURS : le carnet la refuserait.
const DEBUT_ANCIEN = "2026-08-01T15:00:00.000Z";
const SEANCE = "eeeeeeee-eeee-4eee-8eee-000000000001";
const id = (n: number) => `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, "0")}`;
const serie = (n: number, extra = {}) => ({ id: id(n), exerciceId: "squat-bulgare", position: 0, numero: n, chargeKg: 100, reps: 8, ...extra });
let moi: string;
let autre: string;

const series = async () => (await edition.getEditionSeance(moi, SEANCE))?.series ?? [];

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
  await seanceRepository.ouvrirSeance({ id: SEANCE, accountId: moi, programmeId: "full-body-3", jourId: "c", debutA: new Date(DEBUT_ANCIEN) });
  await seanceRepository.enregistrerSerie({ ...serie(1), seanceId: SEANCE, accountId: moi, faiteA: new Date("2026-08-01T15:05:00.000Z") });
  await seanceRepository.terminerSeance(SEANCE, moi, new Date("2026-08-01T16:00:00.000Z"));
});

afterAll(async () => {
  await testDb.close();
});

describe("modifier une séance terminée et ancienne", () => {
  it("le carnet refuse une saisie aussi ancienne, la modification l'accepte", async () => {
    const entete = { id: SEANCE, programmeId: "full-body-3", jourId: "c", debutA: DEBUT_ANCIEN };
    await expect(ecriture.enregistrerSerie(moi, { seance: entete, serie: { ...serie(1), faiteA: DEBUT_ANCIEN } }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await ecriture.modifierSerie(moi, { seanceId: SEANCE, serie: serie(1, { chargeKg: 105, reps: 6 }) });
    expect(await series()).toMatchObject([{ id: id(1), chargeKg: 105, reps: 6, faiteA: "2026-08-01T15:05:00.000Z" }]);
  });

  it("ajoute une série à un exercice, puis à un exercice de la journée sans série", async () => {
    await ecriture.modifierSerie(moi, { seanceId: SEANCE, serie: serie(2) });
    await ecriture.modifierSerie(moi, { seanceId: SEANCE, serie: serie(3, { exerciceId: "dips", position: 1, numero: 1 }) });
    const lues = await series();
    expect(lues.map((s) => [s.position, s.numero])).toEqual([[0, 1], [0, 2], [1, 1]]);
    expect(Date.parse(lues[1]?.faiteA ?? "")).toBeGreaterThan(Date.parse("2026-08-01T15:05:00.000Z"));
  });

  it("la lecture liste les exercices de la journée, séries ou non, et le rejeu ne double rien", async () => {
    await ecriture.modifierSerie(moi, { seanceId: SEANCE, serie: serie(2) });
    const e = await edition.getEditionSeance(moi, SEANCE);
    expect(e?.series).toHaveLength(3);
    expect(e?.exercices.length).toBeGreaterThan(new Set(e?.series.map((s) => s.position)).size);
  });

  it("retire une série et réécrit les notes ; le bilan suit", async () => {
    await ecriture.supprimerSerie(moi, { serieId: id(2) });
    await ecriture.ecrireNotes(moi, { seanceId: SEANCE, notes: "épaule gênée" });
    expect(await series()).toHaveLength(2);
    expect(await lecture.getDetailSeance(moi, SEANCE)).toMatchObject({ notes: "épaule gênée", bilan: { nbSeries: 2 } });
    await ecriture.ecrireNotes(moi, { seanceId: SEANCE, notes: "" });
    expect((await lecture.getDetailSeance(moi, SEANCE))?.notes).toBeNull();
  });

  it("refuse tout sur la séance d'un autre compte", async () => {
    await expect(ecriture.modifierSerie(autre, { seanceId: SEANCE, serie: serie(9) })).rejects.toMatchObject({ code: "forbidden" });
    await expect(ecriture.modifierSerie(autre, { seanceId: SEANCE, serie: serie(1, { chargeKg: 1 }) })).rejects.toMatchObject({ code: "forbidden" });
    await ecriture.supprimerSerie(autre, { serieId: id(1) });
    await expect(ecriture.ecrireNotes(autre, { seanceId: SEANCE, notes: "x" })).rejects.toMatchObject({ code: "not_found" });
    expect(await edition.getEditionSeance(autre, SEANCE)).toBeNull();
    expect(await series()).toMatchObject([{ id: id(1), chargeKg: 105 }, { id: id(3) }]);
  });

  it("refuse une série dont l'identifiant appartient à une autre séance, et un exercice inconnu", async () => {
    const autreSeance = "eeeeeeee-eeee-4eee-8eee-000000000002";
    await seanceRepository.ouvrirSeance({ id: autreSeance, accountId: moi, programmeId: "full-body-3", jourId: "a", debutA: new Date(DEBUT_ANCIEN) });
    await expect(ecriture.modifierSerie(moi, { seanceId: autreSeance, serie: serie(1) })).rejects.toMatchObject({ code: "conflict" });
    await expect(ecriture.modifierSerie(moi, { seanceId: SEANCE, serie: serie(8, { exerciceId: "inconnu" }) })).rejects.toMatchObject({ code: "validation_error" });
  });
});

describe("une série ajoutée à une séance terminée reste avant sa fin", () => {
  const BORNEE = "eeeeeeee-eeee-4eee-8eee-000000000003";
  const FIN = new Date("2026-08-01T16:00:00.000Z");

  it("est datée au plus tard à finA, la durée du bilan ne change pas", async () => {
    await seanceRepository.ouvrirSeance({ id: BORNEE, accountId: moi, programmeId: "full-body-3", jourId: "c", debutA: new Date(DEBUT_ANCIEN) });
    await seanceRepository.enregistrerSerie({ ...serie(20), seanceId: BORNEE, accountId: moi, faiteA: new Date("2026-08-01T15:59:30.000Z") });
    await seanceRepository.terminerSeance(BORNEE, moi, FIN);
    await ecriture.modifierSerie(moi, { seanceId: BORNEE, serie: serie(21, { numero: 2 }) }, MAINTENANT);
    const lues = (await edition.getEditionSeance(moi, BORNEE))?.series ?? [];
    expect(lues.map((s) => s.faiteA).sort()).toEqual(["2026-08-01T15:59:30.000Z", FIN.toISOString()]);
  });
});

describe("rattraper une séance terminée : série manquante et exercice en plus", () => {
  const RATTRAPEE = "eeeeeeee-eeee-4eee-8eee-000000000004";
  const FIN = new Date("2026-08-01T16:00:00.000Z");
  const lire = async () => edition.getEditionSeance(moi, RATTRAPEE);

  it("une série manquante validée rejoint l'exercice prévu, sans être en plus", async () => {
    await seanceRepository.ouvrirSeance({ id: RATTRAPEE, accountId: moi, programmeId: "full-body-3", jourId: "c", debutA: new Date(DEBUT_ANCIEN) });
    await seanceRepository.enregistrerSerie({ ...serie(40, { numero: 1 }), seanceId: RATTRAPEE, accountId: moi, faiteA: new Date("2026-08-01T15:05:00.000Z") });
    await seanceRepository.terminerSeance(RATTRAPEE, moi, FIN);
    await ecriture.modifierSerie(moi, { seanceId: RATTRAPEE, serie: serie(41, { numero: 2 }) });
    const e = await lire();
    expect(e?.series.map((s) => [s.position, s.numero])).toEqual([[0, 1], [0, 2]]);
    expect(e?.exercices).toHaveLength(e?.premierEnPlus ?? -1);
  });

  it("un exercice ajouté hors programme est relu comme en plus, après les créneaux de la journée", async () => {
    const avant = await lire();
    const position = avant?.premierEnPlus ?? 0;
    await ecriture.modifierSerie(moi, { seanceId: RATTRAPEE, serie: serie(42, { exerciceId: "rowing-barre", position, numero: 1 }) });
    const e = await lire();
    expect(e?.exercices).toHaveLength(position + 1);
    expect(e?.exercices.at(-1)).toMatchObject({ exerciceId: "rowing-barre", position, series: 0 });
    expect(e?.premierEnPlus).toBe(position);
    expect(e?.catalogue.some((x) => x.id === "rowing-barre")).toBe(true);
    expect(Date.parse(e?.series.at(-1)?.faiteA ?? "")).toBeLessThanOrEqual(FIN.getTime());
  });
});

describe("positions stables des exercices en plus", () => {
  const STABLE = "eeeeeeee-eeee-4eee-8eee-000000000005";
  const lire = async () => edition.getEditionSeance(moi, STABLE);
  const ecrire = (n: number, exerciceId: string, position: number, numero: number) =>
    ecriture.modifierSerie(moi, { seanceId: STABLE, serie: serie(n, { exerciceId, position, numero }) });

  it("ajouter dips puis rowing, retirer tout le rowing, ajouter une série de dips : un seul dips", async () => {
    await seanceRepository.ouvrirSeance({ id: STABLE, accountId: moi, programmeId: "full-body-3", jourId: "c", debutA: new Date(DEBUT_ANCIEN) });
    const premier = (await lire())?.premierEnPlus ?? 0;
    const dips = positionEnPlusSuivante(premier, []);
    await ecrire(60, "dips", dips, 1);
    const rowing = positionEnPlusSuivante(premier, [dips]);
    await ecrire(61, "rowing-barre", rowing, 1);
    await ecrire(62, "rowing-barre", rowing, 2);
    await ecriture.supprimerSerie(moi, { serieId: id(62) });
    await ecriture.supprimerSerie(moi, { serieId: id(61) });
    expect(positionEnPlusSuivante(premier, [dips])).toBe(rowing);
    await ecrire(63, "dips", dips, 2);
    const e = await lire();
    expect(e?.exercices.slice(premier).map((x) => [x.exerciceId, x.position])).toEqual([["dips", dips]]);
    expect(e?.series.map((s) => [s.exerciceId, s.position, s.numero])).toEqual([["dips", dips, 1], ["dips", dips, 2]]);
  });

  it("retirer tout le premier exercice ajouté laisse le second à sa place", async () => {
    const premier = (await lire())?.premierEnPlus ?? 0;
    const dips = premier;
    const rowing = positionEnPlusSuivante(premier, [dips]);
    await ecrire(64, "rowing-barre", rowing, 1);
    await ecriture.supprimerSerie(moi, { serieId: id(63) });
    await ecriture.supprimerSerie(moi, { serieId: id(60) });
    const e = await lire();
    expect(e?.exercices.slice(premier).map((x) => [x.exerciceId, x.position])).toEqual([["rowing-barre", rowing]]);
    expect(e?.series.map((s) => s.position)).toEqual([rowing]);
  });
});
