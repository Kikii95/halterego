import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Services de séance sur un vrai Postgres en mémoire : le client par défaut est remplacé par PGlite,
// les services sont donc testés tels que la route les appelle (rejeu, refus, rotation, progression, RGPD).
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { erasureRepository } = await import("@/lib/server/repositories/erasure.repo");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const lecture = await import("@/lib/server/services/seance.service");
const { buildExport } = await import("@/lib/server/services/export.service");

const MAINTENANT = new Date("2026-10-21T20:00:00.000Z");
const SEANCE = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1", programmeId: "full-body-3", jourId: "a", debutA: "2026-10-21T18:00:00.000Z" };
const id = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, "0")}`;
const serie = (n: number, reps: number, chargeKg = 80, numero = n) => ({
  seance: SEANCE,
  serie: { id: id(n), exerciceId: "developpe-couche", position: 1, numero, chargeKg, reps, faiteA: `2026-10-21T18:${String(10 + n).padStart(2, "0")}:00.000Z` },
});

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
  await ecriture.choisirProgramme(moi, { programmeId: "full-body-3" });
});

afterAll(async () => {
  await testDb.close();
});

describe("écritures rejouées", () => {
  it("la même série envoyée deux fois n'en crée qu'une, et le rejeu corrige", async () => {
    await ecriture.enregistrerSerie(moi, serie(1, 12), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(1, 12), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(1, 11), MAINTENANT);
    const detail = await lecture.getDetailSeance(moi, SEANCE.id);
    expect(detail?.bilan.lignes[0]?.series.map((s) => s.reps)).toEqual([11]);
  });

  it("refuse la séance d'un autre compte, une date du futur, un exercice inconnu", async () => {
    await expect(ecriture.enregistrerSerie(autre, serie(9, 8), MAINTENANT)).rejects.toMatchObject({ code: "forbidden" });
    const futur = { ...serie(8, 8), seance: { ...SEANCE, id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9", debutA: "2026-10-22T18:00:00.000Z" } };
    await expect(ecriture.enregistrerSerie(moi, futur, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    const inconnu = serie(7, 8);
    inconnu.serie.exerciceId = "inconnu";
    await expect(ecriture.enregistrerSerie(moi, inconnu, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
  });

  it("terminer une séance jamais ouverte est un refus définitif (la file la retire)", async () => {
    const saisie = { seanceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8", finA: MAINTENANT.toISOString() };
    await expect(ecriture.terminerSeance(moi, saisie, MAINTENANT)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("séance en cours, rotation et progression", () => {
  it("une séance non terminée et récente est reprise avec ses séries", async () => {
    await ecriture.enregistrerSerie(moi, serie(1, 12), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(2, 12), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(3, 12), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(4, 12), MAINTENANT);
    const etat = await lecture.getEtatSeance(moi, MAINTENANT);
    if (!etat.programme) throw new Error("programme attendu");
    expect(etat.enCours?.id).toBe(SEANCE.id);
    expect(etat.jour.id).toBe("a");
    expect(etat.enCours?.series).toHaveLength(4);
  });

  it("une fois terminée : journée suivante, puis au retour sur A le banc monte de 2,5 kg (lu en base)", async () => {
    await ecriture.terminerSeance(moi, { seanceId: SEANCE.id, finA: "2026-10-21T19:00:00.000Z" }, MAINTENANT);
    const apres = await lecture.getEtatSeance(moi, MAINTENANT);
    if (!apres.programme) throw new Error("programme attendu");
    expect(apres.enCours).toBeNull();
    expect(apres.jour.id).toBe("b");
    for (const [n, jourId, exerciceId] of [[2, "b", "tractions"], [3, "c", "dips"]] as const) {
      const autreSeance = { ...SEANCE, id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaab${n}`, jourId, debutA: `2026-10-21T19:0${n}:00.000Z` };
      const s = { seance: autreSeance, serie: { ...serie(10 + n, 8).serie, exerciceId, position: 0, numero: 1, faiteA: autreSeance.debutA } };
      await ecriture.enregistrerSerie(moi, s, MAINTENANT);
      await ecriture.terminerSeance(moi, { seanceId: autreSeance.id, finA: autreSeance.debutA }, MAINTENANT);
    }
    const retour = await lecture.getEtatSeance(moi, MAINTENANT);
    if (!retour.programme) throw new Error("programme attendu");
    expect(retour.jour.id).toBe("a");
    const banc = retour.exercices.find((e) => e.exerciceId === "developpe-couche");
    expect(banc?.proposition).toMatchObject({ chargeKg: 82.5, repsCible: 6, motif: "monte" });
    expect(banc?.recordE1rm).toBeCloseTo(112, 6); // 80 × (1 + 12/30)
  });

  it("l'historique résume la séance : durée, séries, charge totale", async () => {
    const s = (await lecture.getHistorique(moi)).find((h) => h.id === SEANCE.id);
    expect(s).toMatchObject({ id: SEANCE.id, nom: "Full body · Séance A", dureeMin: 60, nbSeries: 4, tonnageKg: 3840 });
  });
});

describe("RGPD", () => {
  it("l'export porte les séances et leurs séries", async () => {
    const json = JSON.parse(await buildExport(moi, "json"));
    expect(json.programme.programmeId).toBe("full-body-3");
    expect(json.seances).toHaveLength(3);
    expect(json.seances[0].series).toHaveLength(4);
    expect(await buildExport(moi, "csv")).toContain("developpe-couche · série 4");
  });

  it("l'effacement retire programme, séances et séries", async () => {
    await erasureRepository.deleteAllData(moi);
    expect(await lecture.getProgrammeActif(moi)).toBeNull();
    expect(await lecture.getHistorique(moi)).toEqual([]);
    expect(await lecture.getDetailSeance(moi, SEANCE.id)).toBeNull();
  });
});
