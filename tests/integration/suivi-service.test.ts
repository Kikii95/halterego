import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Suivi calculé : séries par semaine, progression, repas des sept jours et du mois, tels que L24 les lit, sur PGlite.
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
const edition = await import("@/lib/server/services/programmes-edition.service");
const planning = await import("@/lib/server/services/planning.service");
const suivi = await import("@/lib/server/services/suivi.service");

// Jeudi 10/12/2026 : la semaine courante commence le lundi 7.
const MAINTENANT = new Date("2026-12-10T10:00:00.000Z");
const suffixe = (n: number) => String(n).padStart(12, "0");
const seanceId = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${suffixe(n)}`;
const serieId = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${suffixe(n)}`;
const ligneId = (n: number) => `cccccccc-cccc-4ccc-8ccc-${suffixe(n)}`;
const refus = { code: "validation_error" };

let moi: string;
let autre: string;
let compteurSerie = 0;

async function seance(accountId: string, n: number, debut: string, series: [string, number, number][]) {
  await seanceRepository.ouvrirSeance({ id: seanceId(n), accountId, programmeId: "full-body-3", jourId: "a", debutA: new Date(debut) });
  for (const [exerciceId, chargeKg, reps] of series) {
    compteurSerie += 1;
    await seanceRepository.enregistrerSerie({
      id: serieId(compteurSerie),
      seanceId: seanceId(n),
      accountId,
      exerciceId,
      position: 0,
      numero: compteurSerie,
      chargeKg,
      reps,
      faiteA: new Date(debut),
    });
  }
}

async function repas(accountId: string, n: number, jour: string, quantiteG: number, kcal: number, proteines: number, libre = false) {
  await journalRepository.ajouterLignes([
    {
      id: ligneId(n),
      accountId,
      jour,
      repas: "midi",
      source: libre ? "libre" : "ciqual",
      ref: libre ? "libre" : "9104",
      nom: libre ? "Restaurant" : "Riz",
      quantiteG,
      kcal,
      proteines,
      glucides: libre ? null : 20,
      lipides: libre ? null : 2,
    },
  ]);
}

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "suivi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre-suivi@example.com", passwordHash: "x" })).id;
  await edition.creerExercicePerso(moi, { id: "perso-poignets", nom: "Rotations", primaires: ["avant-bras"], materiel: "halteres", polyarticulaire: false });
  await edition.creerExercicePerso(moi, { id: "perso-chauffe", nom: "Échauffement", primaires: [], materiel: "autre", polyarticulaire: false, aCocher: true });
  await edition.choisirProgrammeActif(moi, "full-body-3");
  for (const jourSemaine of [1, 3, 5]) await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine, jourId: "a" });

  await seance(moi, 1, "2026-12-02T09:00:00Z", [["squat", 100, 5], ["squat", 100, 5]]);
  await seance(moi, 2, "2026-12-07T09:00:00Z", [["squat", 100, 8], ["developpe-couche", 80, 8], ["perso-chauffe", 0, 1], ["perso-poignets", 10, 15]]);
  await seance(moi, 3, "2026-12-09T17:00:00Z", [["squat", 100, 6], ["gainage-planche", 0, 60]]);
  await seance(autre, 4, "2026-12-08T09:00:00Z", [["squat", 200, 3], ["tractions", 0, 10]]);
  await seance(autre, 5, "2026-12-09T09:00:00Z", [["squat", 200, 3]]);

  await repas(moi, 1, "2026-12-09", 200, 150, 20);
  await repas(moi, 2, "2026-12-10", 100, 2000, 100);
  await repas(moi, 3, "2026-12-10", 100, 300, 10, true);
  await repas(moi, 4, "2026-11-20", 100, 1800, 90);
  await repas(autre, 5, "2026-12-09", 100, 5000, 400);
});

afterAll(async () => {
  await testDb.close();
});

describe("suiviEntrainement", () => {
  it("huit semaines par défaut, la courante d'abord, séances et séries comptées par semaine", async () => {
    const vue = await suivi.suiviEntrainement(moi, {}, MAINTENANT);
    expect(vue.aujourdHui).toBe("2026-12-10");
    expect(vue.repereSeries).toEqual({ min: 10, max: 20 });
    expect(vue.semaines).toHaveLength(8);
    expect(vue.semaines[0]).toMatchObject({ lundi: "2026-12-07", seances: 2, prevues: 3, series: 5, tonnage: 800 + 640 + 150 + 600 });
    expect(vue.semaines[1]).toMatchObject({ lundi: "2026-11-30", seances: 1, series: 2, tonnage: 1000 });
    expect(vue.semaines[2]).toMatchObject({ seances: 0, tonnage: 0 });
  });

  it("séries par muscle : cases à cocher exclues, exercice perso compté, secondaires pour moitié", async () => {
    const { semaines } = await suivi.suiviEntrainement(moi, { semaines: 1 }, MAINTENANT);
    const serie = (muscle: string) => semaines[0]?.muscles.find((m) => m.muscle === muscle)?.series;
    expect(semaines).toHaveLength(1);
    expect(serie("quadriceps")).toBe(2 + 0);
    expect(serie("avant-bras")).toBe(1);
    expect(serie("pectoraux")).toBe(1);
    expect(serie("triceps")).toBe(0.5);
    expect(serie("dos")).toBe(0);
  });

  it("liste les exercices notés, le plus récemment fait d'abord (à égalité, par identifiant), sans case à cocher", async () => {
    const { exercices } = await suivi.suiviEntrainement(moi, {}, MAINTENANT);
    const ids = exercices.map((e) => e.id);
    expect(ids.slice(0, 2)).toEqual(["gainage-planche", "squat"]);
    expect(ids.indexOf("perso-poignets")).toBeGreaterThan(ids.indexOf("squat"));
    expect(ids).not.toContain("perso-chauffe");
    expect(exercices.find((e) => e.id === "gainage-planche")?.unite).toBe("s");
  });

  it("un autre compte ne voit ni les séances, ni les exercices, ni le planning de celui-ci", async () => {
    const vue = await suivi.suiviEntrainement(autre, {}, MAINTENANT);
    expect(vue.semaines[0]).toMatchObject({ seances: 2, series: 3, prevues: 0, tonnage: 600 + 600 });
    expect(vue.exercices.map((e) => e.id).sort()).toEqual(["squat", "tractions"]);
    const sansRien = await accountRepository.create({ email: "vide-suivi@example.com", passwordHash: "x" });
    const vide = await suivi.suiviEntrainement(sansRien.id, {}, MAINTENANT);
    expect(vide.semaines.every((s) => s.seances === 0)).toBe(true);
    expect(vide.exercices).toEqual([]);
  });

  it("refuse un nombre de semaines hors de 1 à 52, non entier ou non numérique", async () => {
    for (const semaines of [0, 53, 1.5, "8", -1]) {
      await expect(suivi.suiviEntrainement(moi, { semaines }, MAINTENANT)).rejects.toMatchObject(refus);
    }
    expect((await suivi.suiviEntrainement(moi, { semaines: 52 }, MAINTENANT)).semaines).toHaveLength(52);
  });
});

describe("progressionExercice", () => {
  it("rend une ligne par séance, la plus récente d'abord, avec e1RM, écart et record", async () => {
    const vue = await suivi.progressionExercice(moi, "squat");
    expect(vue.exercice).toEqual({ id: "squat", nom: "Squat", unite: "reps" });
    expect(vue.points.map((p) => p.jour)).toEqual(["2026-12-09", "2026-12-07", "2026-12-02"]);
    expect(vue.points.map((p) => p.series)).toEqual([1, 1, 2]);
    expect(vue.points[1]).toMatchObject({ record: true, part: 1 });
    expect(vue.points[1]?.e1rmKg).toBeCloseTo(100 * (1 + 8 / 30), 5);
    expect(vue.points[0]?.ecart).toBeCloseTo(-100 * (2 / 30), 5);
    expect(vue.meilleureE1rmKg).toBeCloseTo(100 * (1 + 8 / 30), 5);
    expect(vue.meilleureChargeKg).toBe(100);
    expect(vue.meilleureDureeS).toBeNull();
  });

  it("un autre compte ne voit pas ces séries : sa propre courbe, à ses charges", async () => {
    const vue = await suivi.progressionExercice(autre, "squat");
    expect(vue.points).toHaveLength(2);
    expect(vue.meilleureChargeKg).toBe(200);
    expect(vue.points.every((p) => p.jour >= "2026-12-08")).toBe(true);
  });

  it("un exercice en secondes rend la tenue la plus longue, sans e1RM", async () => {
    const vue = await suivi.progressionExercice(moi, "gainage-planche");
    expect(vue).toMatchObject({ meilleureDureeS: 60, meilleureE1rmKg: null });
    expect(vue.exercice.unite).toBe("s");
  });

  it("un exercice du catalogue jamais fait rend une progression vide", async () => {
    expect(await suivi.progressionExercice(moi, "hip-thrust")).toMatchObject({ points: [], meilleureE1rmKg: null, meilleureChargeKg: 0 });
  });

  it("refuse un exercice inconnu, l'exercice perso d'un autre compte, une case à cocher et un identifiant vide", async () => {
    await expect(suivi.progressionExercice(moi, "inconnu")).rejects.toMatchObject({ code: "not_found" });
    await expect(suivi.progressionExercice(autre, "perso-poignets")).rejects.toMatchObject({ code: "not_found" });
    await expect(suivi.progressionExercice(moi, "perso-chauffe")).rejects.toMatchObject(refus);
    await expect(suivi.progressionExercice(moi, "")).rejects.toMatchObject(refus);
    await expect(suivi.progressionExercice(moi, 42)).rejects.toMatchObject(refus);
  });
});

describe("suiviRepas", () => {
  it("sept jours : jour sans saisie à null, jour saisi totalisé, ligne libre = macros partielles", async () => {
    const vue = await suivi.suiviRepas(moi, { periode: "7j" }, MAINTENANT);
    expect(vue).toMatchObject({ periode: "7j", mois: null, aujourdHui: "2026-12-10" });
    expect(vue.jours).toHaveLength(7);
    expect(vue.jours[0]).toMatchObject({ jour: "2026-12-04", saisi: false, kcal: null });
    expect(vue.jours[5]).toMatchObject({ jour: "2026-12-09", kcal: 300, proteinesG: 40, macrosPartielles: false });
    expect(vue.jours[6]).toMatchObject({ jour: "2026-12-10", kcal: 2300, proteinesG: 110, macrosPartielles: true });
    expect(vue.moyenne).toMatchObject({ kcal: 1300, joursSaisis: 2, joursTotal: 7, joursPartiels: 1 });
  });

  it("mois : sans mois donné, le mois en cours jusqu'à aujourd'hui ; un mois passé en entier", async () => {
    const courant = await suivi.suiviRepas(moi, { periode: "mois" }, MAINTENANT);
    expect(courant).toMatchObject({ mois: "2026-12" });
    expect(courant.jours).toHaveLength(10);
    expect(courant.moyenne.joursSaisis).toBe(2);
    const passe = await suivi.suiviRepas(moi, { periode: "mois", mois: "2026-11" }, MAINTENANT);
    expect(passe.jours).toHaveLength(30);
    expect(passe.moyenne).toMatchObject({ kcal: 1800, proteinesG: 90, joursSaisis: 1 });
  });

  it("un autre compte ne voit pas ces lignes", async () => {
    const vue = await suivi.suiviRepas(autre, { periode: "7j" }, MAINTENANT);
    expect(vue.moyenne).toMatchObject({ kcal: 5000, joursSaisis: 1 });
    const novembre = await suivi.suiviRepas(autre, { periode: "mois", mois: "2026-11" }, MAINTENANT);
    expect(novembre.moyenne).toMatchObject({ kcal: null, joursSaisis: 0 });
  });

  it("refuse une période inconnue, un mois mal formé ou à venir", async () => {
    for (const saisie of [{ periode: "an" }, {}, { periode: "mois", mois: "2026-13" }, { periode: "mois", mois: "décembre" }, { periode: "mois", mois: "2027-01" }]) {
      await expect(suivi.suiviRepas(moi, saisie, MAINTENANT)).rejects.toMatchObject(refus);
    }
  });
});
