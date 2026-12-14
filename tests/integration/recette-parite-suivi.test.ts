import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 4 : suivi (volume, progression, moyenne des repas) et « Pour toi » sans chiffre du carnet.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { SECTIONS_ETUDES } = await import("@/content/etudes");
const { blocPourToi } = await import("@/lib/etudes/pour-toi");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const journal = await import("@/lib/server/services/journal-ecriture.service");
const suivi = await import("@/lib/server/services/suivi.service");
const { getContexteEtudes } = await import("@/lib/server/services/etudes.service");
const { importer } = await import("@/lib/server/services/import-carnet.service");
const { creerCompte } = await import("../helpers/compte-import");
const { jeuNormal } = await import("../unit/import-carnet-fabrique");

// Jeudi 10/12/2026 : la semaine courante commence le lundi 7.
const MAINTENANT = new Date("2026-12-10T10:00:00.000Z");
const suffixe = (n: number) => String(n).padStart(12, "0");
const seanceId = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${suffixe(n)}`;
const serieId = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${suffixe(n)}`;
const ligneId = (n: number) => `cccccccc-cccc-4ccc-8ccc-${suffixe(n)}`;

let moi: string;
let carnet: string;
let compteur = 0;

async function seance(n: number, jour: string, series: [string, number, number][]) {
  const debutA = `${jour}T09:00:00.000Z`;
  for (const [exerciceId, chargeKg, reps] of series) {
    compteur += 1;
    const serie = { id: serieId(compteur), exerciceId, position: 0, numero: compteur, chargeKg, reps, faiteA: `${jour}T09:${String(compteur).padStart(2, "0")}:00.000Z` };
    await ecriture.enregistrerSerie(moi, { seance: { id: seanceId(n), programmeId: "full-body-3", jourId: "a", debutA }, serie }, MAINTENANT);
  }
}
const libre = (n: number, jour: string, kcal: number, proteines: number) =>
  journal.ajouterRepasLibre(moi, { id: ligneId(n), jour, repas: "midi", nom: "Plat fictif", kcal, proteines }, MAINTENANT);

beforeAll(async () => {
  moi = await creerCompte(testDb.db as DB, "recette-suivi@example.com");
  carnet = await creerCompte(testDb.db as DB, "recette-suivi-carnet@example.com");
  await seance(1, "2026-12-07", [["squat", 100, 8], ["squat", 100, 8], ["developpe-couche", 80, 8]]);
  await seance(2, "2026-12-09", [["squat", 105, 5], ["squat", 100, 6]]);
  await libre(1, "2026-12-08", 2000, 100);
  await libre(2, "2026-12-09", 3000, 140);
});
afterAll(async () => {
  await testDb.close();
});

describe("recette 4 : suivi", () => {
  it("volume par muscle sur la semaine : séries principales entières, secondaires pour moitié", async () => {
    const { semaines } = await suivi.suiviEntrainement(moi, { semaines: 1 }, MAINTENANT);
    const series = (muscle: string) => semaines[0]?.muscles.find((m) => m.muscle === muscle)?.series;
    expect(semaines[0]).toMatchObject({ lundi: "2026-12-07", seances: 2, series: 5 });
    expect(series("quadriceps")).toBe(4);
    expect(series("pectoraux")).toBe(1);
    expect(series("triceps")).toBe(0.5);
    expect(series("dos")).toBe(0);
  });

  it("progression de squat : e1RM d'Epley, la plus récente d'abord, record marqué", async () => {
    const vue = await suivi.progressionExercice(moi, "squat");
    expect(vue.points.map((p) => p.jour)).toEqual(["2026-12-09", "2026-12-07"]);
    const epley = (kg: number, reps: number) => kg * (1 + reps / 30);
    expect(vue.points[1]?.e1rmKg).toBeCloseTo(epley(100, 8), 5);
    expect(vue.points[0]?.e1rmKg).toBeCloseTo(Math.max(epley(105, 5), epley(100, 6)), 5);
    expect(vue.meilleureE1rmKg).toBeCloseTo(epley(100, 8), 5);
    expect(vue.points[1]?.record).toBe(true);
  });

  it("moyenne des repas sur les seuls jours saisis, les jours vides ne tirent pas la moyenne", async () => {
    const vue = await suivi.suiviRepas(moi, { periode: "7j" }, MAINTENANT);
    expect(vue.jours).toHaveLength(7);
    expect(vue.moyenne).toMatchObject({ kcal: 2500, proteinesG: 120, joursSaisis: 2, joursTotal: 7 });
    expect(vue.jours.filter((j) => !j.saisi).every((j) => j.kcal === null)).toBe(true);
  });

  it("un compte sans rien ne reçoit ni série ni moyenne inventée", async () => {
    const vide = await suivi.suiviRepas(carnet, { periode: "7j" }, MAINTENANT);
    expect(vide.moyenne).toMatchObject({ kcal: null, joursSaisis: 0 });
    expect((await suivi.suiviEntrainement(carnet, {}, MAINTENANT)).exercices).toEqual([]);
  });
});

// Les chiffres personnels écrits dans le carnet : ils ne doivent jamais ressortir tels quels.
const CHIFFRES_DU_CARNET = ["64 kg", "2700", "2 700", "2900", "2 900", "130 g", "105 g", "77 g", "140 g", "Pecs 16", "9 séries"];

describe("recette 4 : « Pour toi »", () => {
  it("après l'import, aucun bloc ne reprend un chiffre du carnet, et les valeurs sont celles de l'appli", async () => {
    await importer(carnet, jeuNormal(), { reprendreCible: false });
    const contexte = await getContexteEtudes(carnet, MAINTENANT);
    expect(contexte).not.toBeNull();
    const blocs = SECTIONS_ETUDES.flatMap((s) => blocPourToi(s, contexte) ?? []);
    expect(blocs.length).toBeGreaterThan(0);
    const texte = JSON.stringify(blocs);
    for (const chiffre of CHIFFRES_DU_CARNET) expect(texte, chiffre).not.toContain(chiffre);
    expect(contexte).toMatchObject({ kcalReglee: false, proteinesReglees: false });
  });

  it("avec « reprendre la cible du carnet », « Pour toi » dit seulement « réglée à la main »", async () => {
    const reprise = await creerCompte(testDb.db as DB, "recette-suivi-reprise@example.com");
    await importer(reprise, jeuNormal(), { reprendreCible: true });
    const contexte = await getContexteEtudes(reprise, MAINTENANT);
    expect(contexte).toMatchObject({ kcalReglee: true, proteinesReglees: true });
    const texte = JSON.stringify(SECTIONS_ETUDES.flatMap((s) => blocPourToi(s, contexte) ?? []));
    expect(texte).toContain("réglée à la main");
  });
});
