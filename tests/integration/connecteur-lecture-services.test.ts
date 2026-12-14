import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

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
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { getHistoriquePage, getHistorique } = await import("@/lib/server/services/seance.service");
const { lirePesees } = await import("@/lib/server/services/pesees.service");
const { decoderCurseur, encoderCurseur } = await import("@/lib/server/services/curseur");

let moi: string;
let autre: string;

const idSeance = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;
const jourDe = (n: number) => new Date(Date.UTC(2026, 10, n, 18, 0, 0));

beforeAll(async () => {
  const db = testDb.db as DB;
  moi = (await accountRepository.create({ email: "lecture-moi@example.com", passwordHash: "x" }, db)).id;
  autre = (await accountRepository.create({ email: "lecture-autre@example.com", passwordHash: "x" }, db)).id;
  // Cinq séances à moi ; les numéros 4 et 5 ont le même début (l'id départage) ; une séance chez l'autre compte.
  const mes = [1, 2, 3, 4, 5].map((n) => ({
    id: idSeance(n),
    accountId: moi,
    programmeId: "carnet-programme",
    jourId: "jambes",
    debutA: n === 5 ? jourDe(4) : jourDe(n),
  }));
  await seanceRepository.ajouterSeances([...mes, { id: idSeance(9), accountId: autre, programmeId: "carnet-programme", jourId: "jambes", debutA: jourDe(20) }], db);
  const series = [...mes.map((s, i) => ({ s, i })), { s: { id: idSeance(9), accountId: autre, debutA: jourDe(20) }, i: 9 }].map(({ s, i }) => ({
    id: `eeeeeeee-eeee-4eee-8eee-${String(i).padStart(12, "0")}`,
    seanceId: s.id,
    accountId: s.accountId,
    exerciceId: "carnet-lcurl",
    position: 1,
    numero: 1,
    chargeKg: 40,
    reps: 10,
    faiteA: new Date(s.debutA.getTime() + 60_000),
  }));
  await seanceRepository.ajouterSeries(series, db);
  await journalRepository.ajouterPesees(
    [
      { accountId: moi, jour: "2026-11-01", poidsKg: 80 },
      { accountId: moi, jour: "2026-11-10", poidsKg: 79.4 },
      { accountId: moi, jour: "2026-12-05", poidsKg: 78.8 },
      { accountId: autre, jour: "2026-11-05", poidsKg: 55 },
    ],
    db,
  );
});

afterAll(async () => {
  await testDb.close();
});

describe("historique par curseur", () => {
  it("parcourt tout l'historique page par page, sans doublon ni trou, jamais l'autre compte", async () => {
    const vus: string[] = [];
    let curseur: string | undefined;
    let pages = 0;
    do {
      const page = await getHistoriquePage(moi, { limite: 2, ...(curseur ? { curseur } : {}) });
      vus.push(...page.seances.map((s) => s.id));
      curseur = page.curseurSuivant;
      pages += 1;
    } while (curseur);
    expect(pages).toBe(3);
    expect(vus).toEqual([idSeance(5), idSeance(4), idSeance(3), idSeance(2), idSeance(1)]);
  });

  it("sans curseur ni limite : première page de 20 au plus, sans suite quand tout tient", async () => {
    const page = await getHistoriquePage(moi, {});
    expect(page.seances).toHaveLength(5);
    expect(page.curseurSuivant).toBeUndefined();
  });

  it("garde la page fixe de getHistorique intacte", async () => {
    expect((await getHistorique(moi)).map((s) => s.id)).toEqual([idSeance(5), idSeance(4), idSeance(3), idSeance(2), idSeance(1)]);
  });

  it("refuse une limite de 51, une limite de 0 et un curseur forgé", async () => {
    await expect(getHistoriquePage(moi, { limite: 51 })).rejects.toMatchObject({ code: "validation_error" });
    await expect(getHistoriquePage(moi, { limite: 0 })).rejects.toMatchObject({ code: "validation_error" });
    await expect(getHistoriquePage(moi, { curseur: "pas-un-curseur" })).rejects.toMatchObject({ code: "validation_error" });
  });

  it("un curseur d'un autre compte ne donne que les séances du compte appelant", async () => {
    const curseur = encoderCurseur({ debutA: jourDe(30), id: idSeance(9) });
    const page = await getHistoriquePage(autre, { curseur });
    expect(page.seances.map((s) => s.id)).toEqual([idSeance(9)]);
    const chezMoi = await getHistoriquePage(moi, { curseur });
    expect(chezMoi.seances.map((s) => s.id)).not.toContain(idSeance(9));
  });

  it("encode et décode la même position", () => {
    const position = { debutA: jourDe(4), id: idSeance(4) };
    expect(decoderCurseur(encoderCurseur(position))).toEqual(position);
  });
});

describe("lecture des pesées", () => {
  it("rend les pesées de la fenêtre, la plus ancienne d'abord, bornes comprises", async () => {
    expect(await lirePesees(moi, { du: "2026-11-01", au: "2026-11-30" })).toEqual([
      { jour: "2026-11-01", poidsKg: 80 },
      { jour: "2026-11-10", poidsKg: 79.4 },
    ]);
  });

  it("ne rend jamais les pesées d'un autre compte", async () => {
    expect(await lirePesees(moi, { du: "2026-11-05", au: "2026-11-05" })).toEqual([]);
    expect(await lirePesees(autre, { du: "2026-11-05", au: "2026-11-05" })).toEqual([{ jour: "2026-11-05", poidsKg: 55 }]);
  });

  it("accepte 31 jours et refuse 32, une fin avant le début, une date mal formée", async () => {
    await expect(lirePesees(moi, { du: "2026-12-01", au: "2026-12-31" })).resolves.toHaveLength(1);
    await expect(lirePesees(moi, { du: "2026-12-01", au: "2027-01-01" })).rejects.toMatchObject({ code: "validation_error" });
    await expect(lirePesees(moi, { du: "2026-12-05", au: "2026-12-01" })).rejects.toMatchObject({ code: "validation_error" });
    await expect(lirePesees(moi, { du: "demain", au: "2026-12-01" })).rejects.toMatchObject({ code: "validation_error" });
  });
});
