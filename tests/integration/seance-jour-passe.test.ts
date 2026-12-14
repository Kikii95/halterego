import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Une séance déjà commencée un jour passé se retrouve au rechargement : même programme, même journée, même jour du compte.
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
const lecture = await import("@/lib/server/services/seance.service");

// Mercredi 21/10/2026, fuseau Europe/Paris (UTC+2 à cette date).
const MAINTENANT = new Date("2026-10-21T10:00:00.000Z");
const JOUR_PASSE = "2026-10-18";
const seanceId = (n: number) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, "0")}`;
const serieId = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;
const entete = (n: number, jourId: string, debutA: string, programmeId = "full-body-3") => ({ id: seanceId(n), programmeId, jourId, debutA });

async function noterSerie(n: number, e: ReturnType<typeof entete>, numero: number) {
  const faiteA = new Date(Date.parse(e.debutA) + numero * 60_000).toISOString();
  const serie = { id: serieId(n * 10 + numero), exerciceId: "squat", position: 0, numero, chargeKg: 100, reps: 8, faiteA };
  await ecriture.enregistrerSerie(moi, { seance: e, serie }, MAINTENANT);
}

const etat = async (choix = {}) => {
  const e = await lecture.getEtatSeance(moi, MAINTENANT, choix);
  if (!e.programme) throw new Error("programme attendu");
  return e;
};

let moi: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  await ecriture.choisirProgramme(moi, { programmeId: "full-body-3" });
});

afterAll(async () => {
  await testDb.close();
});

describe("séance d'un jour passé retrouvée au rechargement", () => {
  it("sans séance ce jour-là : rien à reprendre, la rotation propose la journée", async () => {
    expect(await etat({ date: JOUR_PASSE })).toMatchObject({ origine: "rotation", date: JOUR_PASSE, enCours: null });
  });

  it("une séance commencée ce jour-là est reprise, avec sa journée et ses séries, sans choix de journée", async () => {
    const commencee = entete(1, "c", "2026-10-18T15:00:00.000Z");
    await noterSerie(1, commencee, 1);
    await noterSerie(1, commencee, 2);
    const e = await etat({ date: JOUR_PASSE });
    expect(e).toMatchObject({ origine: "en-cours", date: JOUR_PASSE, jour: { id: "c" } });
    expect(e.enCours?.id).toBe(commencee.id);
    expect(e.enCours?.series.map((s) => s.numero)).toEqual([1, 2]);
  });

  it("la journée choisie explicitement la retrouve aussi ; une autre journée repart d'une séance neuve", async () => {
    expect((await etat({ date: JOUR_PASSE, jourId: "c" })).enCours?.id).toBe(seanceId(1));
    expect(await etat({ date: JOUR_PASSE, jourId: "a" })).toMatchObject({ origine: "choisie", jour: { id: "a" }, enCours: null });
  });

  it("une séance terminée est reprise elle aussi : on ne la recrée pas", async () => {
    await ecriture.terminerSeance(moi, { seanceId: seanceId(1), finA: "2026-10-18T16:00:00.000Z" }, MAINTENANT);
    expect((await etat({ date: JOUR_PASSE })).enCours).toMatchObject({ id: seanceId(1) });
  });

  it("un autre jour, ou un autre programme, ne la reprend pas", async () => {
    expect((await etat({ date: "2026-10-17" })).enCours).toBeNull();
    const autreProgramme = entete(2, "haut-a", "2026-10-16T15:00:00.000Z", "haut-bas-4");
    await noterSerie(2, autreProgramme, 1);
    expect((await etat({ date: "2026-10-16" })).enCours).toBeNull();
  });

  it("le jour se lit dans le fuseau du compte : 00 h 30 à Paris le 20 n'appartient pas au 19", async () => {
    const tard = entete(3, "b", "2026-10-19T22:30:00.000Z");
    await noterSerie(3, tard, 1);
    expect((await etat({ date: "2026-10-19" })).enCours).toBeNull();
    expect((await etat({ date: "2026-10-20" })).enCours?.id).toBe(tard.id);
  });

  it("deux séances le même jour et de la même journée : la plus récente est reprise", async () => {
    const premiere = entete(4, "a", "2026-10-14T08:00:00.000Z");
    const seconde = entete(5, "a", "2026-10-14T18:00:00.000Z");
    await noterSerie(4, premiere, 1);
    await noterSerie(5, seconde, 1);
    expect((await etat({ date: "2026-10-14" })).enCours?.id).toBe(seconde.id);
  });

  it("aujourd'hui garde son comportement : une séance d'un jour passé ne devient pas la séance en cours", async () => {
    const e = await etat();
    expect(e.date).toBe("2026-10-21");
    expect(e.enCours).toBeNull();
  });
});
