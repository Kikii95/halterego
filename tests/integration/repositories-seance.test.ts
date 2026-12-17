import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { seanceRepository } from "@/lib/server/repositories/seance.repo";
import { makeTestDb, type TestDb } from "../helpers/test-db";

let ctx: TestDb;
let moi: string;
let autre: string;

const SEANCE_ID = "dddddddd-dddd-4ddd-8ddd-000000000001";
const serieId = (n: number) => `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, "0")}`;
const DEBUT = new Date("2026-11-10T18:00:00.000Z");

beforeAll(async () => {
  ctx = await makeTestDb();
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" }, ctx.db)).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" }, ctx.db)).id;
  await seanceRepository.ouvrirSeance({ id: SEANCE_ID, accountId: moi, programmeId: "carnet-programme", jourId: "jambes", debutA: DEBUT }, ctx.db);
  for (const n of [1, 2]) {
    await seanceRepository.enregistrerSerie(
      { id: serieId(n), seanceId: SEANCE_ID, accountId: moi, exerciceId: "carnet-lcurl", position: 1, numero: n, chargeKg: 40 + n, reps: 10, faiteA: new Date(DEBUT.getTime() + n * 60_000) },
      ctx.db,
    );
  }
});

afterAll(async () => {
  await ctx.close();
});

describe("seanceRepository : notes", () => {
  it("écrit les notes, la dernière écriture gagne, null les efface", async () => {
    expect(await seanceRepository.ecrireNotes(SEANCE_ID, moi, "genou raide", ctx.db)).toBe(true);
    expect((await seanceRepository.findSeance(SEANCE_ID, ctx.db))?.notes).toBe("genou raide");
    await seanceRepository.ecrireNotes(SEANCE_ID, moi, "ok", ctx.db);
    expect((await seanceRepository.findSeance(SEANCE_ID, ctx.db))?.notes).toBe("ok");
    await seanceRepository.ecrireNotes(SEANCE_ID, moi, null, ctx.db);
    expect((await seanceRepository.findSeance(SEANCE_ID, ctx.db))?.notes).toBeNull();
  });

  it("refuse la séance d'un autre compte ou inexistante, sans rien écrire", async () => {
    expect(await seanceRepository.ecrireNotes(SEANCE_ID, autre, "piraté", ctx.db)).toBe(false);
    expect(await seanceRepository.ecrireNotes("dddddddd-dddd-4ddd-8ddd-00000000ffff", moi, "x", ctx.db)).toBe(false);
    expect((await seanceRepository.findSeance(SEANCE_ID, ctx.db))?.notes).toBeNull();
  });
});

describe("seanceRepository : suppression et restauration", () => {
  it("ne supprime pas la séance d'un autre compte", async () => {
    expect(await seanceRepository.supprimerSeance(SEANCE_ID, autre, ctx.db)).toBeNull();
    expect(await seanceRepository.findSeance(SEANCE_ID, ctx.db)).not.toBeNull();
    expect(await seanceRepository.seriesDeSeance(SEANCE_ID, moi, ctx.db)).toHaveLength(2);
  });

  it("supprime réellement la séance et ses séries, et rend de quoi la recréer", async () => {
    await seanceRepository.ecrireNotes(SEANCE_ID, moi, "à garder", ctx.db);
    const paquet = await seanceRepository.supprimerSeance(SEANCE_ID, moi, ctx.db);
    expect(paquet?.seance.id).toBe(SEANCE_ID);
    expect(paquet?.series.map((s) => s.numero)).toEqual([1, 2]);
    expect(await seanceRepository.findSeance(SEANCE_ID, ctx.db)).toBeNull();
    expect(await seanceRepository.seriesDeSeance(SEANCE_ID, moi, ctx.db)).toEqual([]);
    expect(await seanceRepository.supprimerSeance(SEANCE_ID, moi, ctx.db)).toBeNull();
  });

  it("restaure la séance telle quelle (notes, séries, horodatages), puis rejoue sans doublon", async () => {
    const avant = await seanceRepository.supprimerSeance(SEANCE_ID, moi, ctx.db);
    expect(avant).toBeNull();
    const paquet = {
      seance: { id: SEANCE_ID, accountId: moi, programmeId: "carnet-programme", jourId: "jambes", debutA: DEBUT, finA: null, notes: "à garder", maison: false, createdAt: new Date("2026-11-10T18:00:01.000Z") },
      series: [1, 2].map((n) => ({
        id: serieId(n), seanceId: SEANCE_ID, accountId: moi, exerciceId: "carnet-lcurl", position: 1, numero: n,
        chargeKg: 40 + n, reps: 10, faiteA: new Date(DEBUT.getTime() + n * 60_000), updatedAt: new Date("2026-11-10T18:05:00.000Z"),
      })),
    };
    expect(await seanceRepository.restaurerSeance(paquet, ctx.db)).toBe(true);
    expect(await seanceRepository.findSeance(SEANCE_ID, ctx.db)).toEqual(paquet.seance);
    expect(await seanceRepository.seriesDeSeance(SEANCE_ID, moi, ctx.db)).toEqual(paquet.series);
    expect(await seanceRepository.restaurerSeance(paquet, ctx.db)).toBe(false);
    expect(await seanceRepository.seriesDeSeance(SEANCE_ID, moi, ctx.db)).toHaveLength(2);
  });

  it("restaure une séance sans série", async () => {
    const id = "dddddddd-dddd-4ddd-8ddd-000000000002";
    const seance = { id, accountId: moi, programmeId: "full-body-3", jourId: "a", debutA: DEBUT, finA: null, notes: null, maison: false, createdAt: DEBUT };
    expect(await seanceRepository.restaurerSeance({ seance, series: [] }, ctx.db)).toBe(true);
    expect(await seanceRepository.findSeance(id, ctx.db)).toEqual(seance);
  });
});
