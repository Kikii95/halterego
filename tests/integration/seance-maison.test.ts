import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Séance faite à la maison (ADR-0006) : lieu fixé à la première série, historique séparé, rotation, rattrapage, export.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { ecrireProgrammePerso } = await import("@/lib/server/services/programmes.service");
const { mettreAJourProgrammePerso } = await import("@/lib/server/services/programmes-edition.service");
const { ecrireVersionMaison } = await import("@/lib/server/services/version-maison.service");
const { choisirProgramme, enregistrerSerie, restaurerSeance, supprimerSeance, terminerSeance } = await import("@/lib/server/services/seance-ecriture.service");
const { getEtatSeance, getHistoriquePage, getDetailSeance } = await import("@/lib/server/services/seance.service");
const { getEditionSeance } = await import("@/lib/server/services/seance-edition.service");
const { buildExport } = await import("@/lib/server/services/export.service");

const PROG = "perso-lieu";
const traction = { exerciceId: "tractions", series: 3, repsMin: 6, repsMax: 10 };
const salle = { exerciceId: "rowing-barre", series: 3, repsMin: 6, repsMax: 10 };
const programme = {
  id: PROG, nom: "Lieu", description: "", seancesParSemaine: 2,
  jours: [{ jourId: "dos", nom: "Dos", creneaux: [salle, traction] }, { jourId: "jambes", nom: "Jambes", creneaux: [salle] }],
};
const MAINTENANT = new Date("2026-12-10T10:00:00.000Z");
const uuid = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`;
let moi: string;
let compteur = 100;

interface Note {
  seanceId: string;
  jourId: string;
  minutes: number;
  exerciceId: string;
  reps: number;
  maison: boolean;
  chargeKg?: number;
}

async function noter({ seanceId, jourId, minutes, exerciceId, reps, maison, chargeKg = 0 }: Note) {
  const t = (m: number) => new Date(MAINTENANT.getTime() - 24 * 3_600_000 + m * 60_000).toISOString();
  compteur += 1;
  await enregistrerSerie(moi, {
    seance: { id: seanceId, programmeId: PROG, jourId, debutA: t(minutes), maison },
    serie: { id: uuid(compteur), exerciceId, position: 0, numero: 1, chargeKg, reps, faiteA: t(minutes + 1) },
  }, MAINTENANT);
  return t(minutes + 30);
}

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "lieu@example.com", passwordHash: "x" })).id;
  await ecrireProgrammePerso(moi, programme);
  await choisirProgramme(moi, { programmeId: PROG });
  await ecrireVersionMaison(moi, { programmeId: PROG, jourId: "dos", creneaux: [{ ...traction }, { exerciceId: "pompes", series: 3, repsMin: 8, repsMax: 15 }] });
});

afterAll(async () => {
  await testDb.close();
});

describe("séance maison", () => {
  it("refuse maison sur une journée sans version maison, et n'écrit rien", async () => {
    await expect(noter({ seanceId: uuid(1), jourId: "jambes", minutes: 0, exerciceId: "rowing-barre", reps: 8, maison: true })).rejects.toMatchObject({ code: "validation_error" });
    expect((await getHistoriquePage(moi, {})).seances).toHaveLength(0);
  });

  it("la première série fixe le lieu ; un rejeu avec l'autre lieu ne le change pas", async () => {
    await noter({ seanceId: uuid(2), jourId: "dos", minutes: 0, exerciceId: "tractions", reps: 10, maison: true });
    await noter({ seanceId: uuid(2), jourId: "dos", minutes: 0, exerciceId: "tractions", reps: 10, maison: false });
    const [seance] = (await getHistoriquePage(moi, {})).seances;
    expect(seance).toMatchObject({ id: uuid(2), maison: true });
    expect(seance?.nom).toBe("Lieu · Dos · maison");
    expect((await getDetailSeance(moi, uuid(2)))).toMatchObject({ maison: true, nom: "Lieu · Dos · maison" });
  });

  it("compte comme la journée du programme : la rotation avance, la reprise rend le lieu", async () => {
    const etat = await getEtatSeance(moi, MAINTENANT);
    if (etat.programme === null) throw new Error("programme attendu");
    expect(etat.jour.id).toBe("jambes");
    expect(etat.maison).toBe(false);
    const repris = await getEtatSeance(moi, MAINTENANT, { jourId: "dos" });
    if (repris.programme === null) throw new Error("programme attendu");
    expect(repris.exercicesMaison?.map((e) => e.exerciceId)).toEqual(["tractions", "pompes"]);
    expect(etat.exercicesMaison).toBeNull();
  });

  it("l'historique maison reste à la maison : les tractions de salle ne le voient pas, et inversement", async () => {
    await noter({ seanceId: uuid(2), jourId: "dos", minutes: 0, exerciceId: "tractions", reps: 10, maison: true });
    await terminerSeance(moi, { seanceId: uuid(2), finA: new Date(MAINTENANT.getTime() - 23 * 3_600_000).toISOString() }, MAINTENANT);
    await noter({ seanceId: uuid(3), jourId: "dos", minutes: 120, exerciceId: "tractions", reps: 8, maison: false, chargeKg: 10 });
    const etat = await getEtatSeance(moi, MAINTENANT, { jourId: "dos" });
    if (etat.programme === null) throw new Error("programme attendu");
    const tractionsSalle = etat.exercices.find((e) => e.exerciceId === "tractions");
    const tractionsMaison = etat.exercicesMaison?.find((e) => e.exerciceId === "tractions");
    expect(tractionsSalle?.proposition.chargeKg).toBe(10);
    expect(tractionsMaison?.proposition).toMatchObject({ chargeKg: 0, motif: "maintien" });
  });

  it("rattrapage : relit la liste maison, `premierEnPlus` en suit la longueur", async () => {
    const maison = await getEditionSeance(moi, uuid(2));
    const salleEdition = await getEditionSeance(moi, uuid(3));
    expect(maison).toMatchObject({ maison: true, premierEnPlus: 2, nom: "Lieu · Dos · maison" });
    expect(maison?.exercices.map((e) => e.exerciceId).slice(0, 2)).toEqual(["tractions", "pompes"]);
    expect(salleEdition).toMatchObject({ maison: false, premierEnPlus: 2 });
    expect(salleEdition?.exercices[0]?.exerciceId).toBe("rowing-barre");
  });

  it("l'export JSON porte le lieu de chaque séance, le CSV une ligne « lieu »", async () => {
    const json = JSON.parse(await buildExport(moi, "json")) as { seances: { id: string; maison: boolean }[] };
    expect(json.seances.find((s) => s.id === uuid(2))?.maison).toBe(true);
    expect(json.seances.find((s) => s.id === uuid(3))?.maison).toBe(false);
    expect(await buildExport(moi, "csv")).toMatch(/^"lieu","perso-lieu\/dos","maison",/m);
  });
});

describe("version maison retirée après la séance", () => {
  const MAISON_ID = uuid(2);

  async function retirerLaVersionMaison() {
    await mettreAJourProgrammePerso(moi, { ...programme, jours: programme.jours.map((j) => ({ ...j, maison: null })) });
    const etat = await getEtatSeance(moi, MAINTENANT, { jourId: "dos" });
    if (etat.programme === null) throw new Error("programme attendu");
    expect(etat.exercicesMaison).toBeNull();
  }

  it("une série ajoutée à la séance existante est acceptée et garde le lieu", async () => {
    await retirerLaVersionMaison();
    await noter({ seanceId: MAISON_ID, jourId: "dos", minutes: 0, exerciceId: "pompes", reps: 12, maison: true });
    expect((await getDetailSeance(moi, MAISON_ID))?.maison).toBe(true);
  });

  it("une nouvelle séance maison reste refusée", async () => {
    await expect(noter({ seanceId: uuid(4), jourId: "dos", minutes: 300, exerciceId: "tractions", reps: 8, maison: true })).rejects.toMatchObject({ code: "validation_error" });
  });

  it("la suppression s'annule : la séance revient avec son lieu", async () => {
    const paquet = await supprimerSeance(moi, { seanceId: MAISON_ID });
    expect(await getDetailSeance(moi, MAISON_ID)).toBeNull();
    expect(await restaurerSeance(moi, paquet, MAINTENANT)).toBe(true);
    expect(await getDetailSeance(moi, MAISON_ID)).toMatchObject({ maison: true, nom: "Lieu · Dos · maison" });
  });

  it("le rattrapage ne prévoit rien : toutes les séries sont en plus, le nom garde « maison »", async () => {
    const edition = await getEditionSeance(moi, MAISON_ID);
    expect(edition).toMatchObject({ maison: true, premierEnPlus: 0, nom: "Lieu · Dos · maison" });
    expect(edition?.exercices.length).toBeGreaterThan(0);
    expect(edition?.series.length).toBeGreaterThan(0);
  });

  it("l'état d'une séance passée ne déclare plus le lieu maison", async () => {
    const etat = await getEtatSeance(moi, MAINTENANT, { jourId: "dos", date: "2026-12-09" });
    if (etat.programme === null) throw new Error("programme attendu");
    expect(etat).toMatchObject({ maison: false, exercicesMaison: null });
  });
});
