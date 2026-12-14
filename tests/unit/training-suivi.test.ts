import { describe, expect, it } from "vitest";
import { MUSCLES_SUIVI, catalogueAvec, CATALOGUE_DU_CODE, progressionExercice, semainesDuSuivi, seriesParMuscle, type Exercice, type SerieDuSuivi } from "@/lib/training";

// « Aujourd'hui » = jeudi 10 décembre 2026 ; la semaine courante commence le lundi 7. Fuseau Paris (UTC+1 en hiver).
const PARIS = "Europe/Paris";
const AUJOURDHUI = "2026-12-10";
const OPTIONS = { aujourdHui: AUJOURDHUI, fuseau: PARIS, semaines: 8, prevues: 3 };

const perso: Exercice[] = [
  { id: "perso-poignets", nom: "Rotations d'avant-bras", primaires: ["avant-bras"], secondaires: [], materiel: "halteres", polyarticulaire: false },
  { id: "perso-echauffement", nom: "Échauffement", primaires: ["dos"], secondaires: [], materiel: "autre", polyarticulaire: false, aCocher: true },
];
const catalogue = catalogueAvec(perso);

const serie = (seanceId: string, debut: string, exerciceId: string, chargeKg: number, reps: number): SerieDuSuivi => ({
  seanceId,
  debutA: new Date(debut),
  exerciceId,
  chargeKg,
  reps,
});
const fois = (n: number, f: (i: number) => SerieDuSuivi) => Array.from({ length: n }, (_, i) => f(i));
const muscle = (series: readonly SerieDuSuivi[], nom: (typeof MUSCLES_SUIVI)[number], cat = catalogue) =>
  seriesParMuscle(series, cat).find((m) => m.muscle === nom);

describe("séries par muscle", () => {
  it("rend les onze muscles dans l'ordre du carnet, tous à zéro sous le repère", () => {
    const vide = seriesParMuscle([], catalogue);
    expect(vide.map((m) => m.muscle)).toEqual(MUSCLES_SUIVI);
    expect(vide).toHaveLength(11);
    expect(vide.every((m) => m.series === 0 && m.zone === "sous")).toBe(true);
  });

  it("un muscle primaire compte 1 par série, un secondaire la moitié", () => {
    const series = fois(4, () => serie("s1", "2026-12-07T09:00:00Z", "developpe-couche", 80, 8));
    expect(muscle(series, "pectoraux")).toMatchObject({ series: 4, zone: "sous" });
    expect(muscle(series, "triceps")?.series).toBe(2);
    expect(muscle(series, "epaules")?.series).toBe(2);
    expect(muscle(series, "dos")?.series).toBe(0);
  });

  it("le repère 10 à 20 : 9,5 sous, 10 et 20 dans, 20,5 au-dessus", () => {
    const biceps = (n: number) => muscle(fois(n, () => serie("s1", "2026-12-07T09:00:00Z", "curl-barre", 30, 10)), "biceps");
    expect(biceps(9)).toMatchObject({ series: 9, zone: "sous" });
    expect(biceps(10)).toMatchObject({ series: 10, zone: "dans" });
    expect(biceps(20)).toMatchObject({ series: 20, zone: "dans" });
    expect(biceps(21)).toMatchObject({ series: 21, zone: "au-dessus" });
    const demi = fois(19, () => serie("s1", "2026-12-07T09:00:00Z", "developpe-couche", 80, 8));
    expect(muscle(demi, "triceps")).toMatchObject({ series: 9.5, zone: "sous" });
  });

  it("un exercice personnel compte pour ses muscles ; un exercice inconnu ou une case à cocher, pour aucun", () => {
    const series = [
      serie("s1", "2026-12-07T09:00:00Z", "perso-poignets", 10, 15),
      serie("s1", "2026-12-07T09:00:00Z", "perso-echauffement", 0, 1),
      serie("s1", "2026-12-07T09:00:00Z", "carnet-supprime", 50, 10),
    ];
    const total = seriesParMuscle(series, catalogue).reduce((t, m) => t + m.series, 0);
    expect(muscle(series, "avant-bras")?.series).toBe(1);
    expect(muscle(series, "dos")?.series).toBe(0);
    expect(total).toBe(1);
  });
});

describe("semaines du suivi", () => {
  it("semaine vide : huit semaines à zéro, la courante d'abord, du lundi 7 au lundi 19 octobre", () => {
    const semaines = semainesDuSuivi([], catalogue, OPTIONS);
    expect(semaines).toHaveLength(8);
    expect(semaines[0]?.lundi).toBe("2026-12-07");
    expect(semaines[7]?.lundi).toBe("2026-10-19");
    expect(semaines.every((s) => s.seances === 0 && s.series === 0 && s.tonnage === 0 && s.part === 0 && s.prevues === 3)).toBe(true);
    expect(semaines[0]?.muscles).toHaveLength(11);
  });

  it("compte séances distinctes, séries, tonnage et muscles ; la semaine d'avant reste à part", () => {
    const series = [
      ...fois(3, () => serie("a", "2026-12-07T09:00:00Z", "squat", 100, 5)),
      ...fois(2, () => serie("b", "2026-12-09T17:00:00Z", "curl-barre", 30, 10)),
      ...fois(1, () => serie("c", "2026-12-02T17:00:00Z", "squat", 100, 10)),
    ];
    const [courante, avant] = semainesDuSuivi(series, catalogue, OPTIONS);
    expect(courante).toMatchObject({ seances: 2, series: 5, tonnage: 3 * 500 + 2 * 300 });
    expect(courante?.muscles.find((m) => m.muscle === "quadriceps")?.series).toBe(3);
    expect(avant).toMatchObject({ lundi: "2026-11-30", seances: 1, series: 1, tonnage: 1000 });
  });

  it("la part est le tonnage face à la plus lourde des semaines affichées", () => {
    const series = [serie("a", "2026-12-08T09:00:00Z", "squat", 100, 5), serie("b", "2026-12-01T09:00:00Z", "squat", 100, 10)];
    const [courante, avant] = semainesDuSuivi(series, catalogue, OPTIONS);
    expect(avant?.part).toBe(1);
    expect(courante?.part).toBe(0.5);
  });

  it("superset : deux exercices en alternance dans une seule séance, chacun garde ses séries", () => {
    const series = [
      serie("a", "2026-12-07T09:00:00Z", "developpe-couche", 80, 8),
      serie("a", "2026-12-07T09:03:00Z", "tractions", 0, 8),
      serie("a", "2026-12-07T09:06:00Z", "developpe-couche", 80, 8),
      serie("a", "2026-12-07T09:09:00Z", "tractions", 0, 8),
    ];
    const [courante] = semainesDuSuivi(series, catalogue, OPTIONS);
    expect(courante).toMatchObject({ seances: 1, series: 4, tonnage: 2 * 640 });
    expect(courante?.muscles.find((m) => m.muscle === "pectoraux")?.series).toBe(2);
    expect(courante?.muscles.find((m) => m.muscle === "dos")?.series).toBe(2);
  });

  it("une case à cocher ne compte ni en série, ni en tonnage, ni en muscle ; un gainage compte en série et en muscle, pas en tonnage", () => {
    const series = [
      serie("a", "2026-12-07T09:00:00Z", "perso-echauffement", 0, 1),
      serie("a", "2026-12-07T09:05:00Z", "gainage-planche", 10, 60),
      serie("a", "2026-12-07T09:06:00Z", "leg-extension", 50, 10),
    ];
    const [courante] = semainesDuSuivi(series, catalogue, OPTIONS);
    expect(courante).toMatchObject({ seances: 1, series: 2, tonnage: 500 });
    expect(courante?.muscles.find((m) => m.muscle === "abdominaux")?.series).toBe(1);
    expect(courante?.muscles.find((m) => m.muscle === "dos")?.series).toBe(0);
  });

  it("changement d'heure : à 23 h 30 le dimanche de la bascule la séance reste dans la semaine finie, à 00 h 30 elle ouvre la suivante", () => {
    const series = [
      serie("dimanche", "2026-10-25T22:30:00Z", "squat", 100, 5),
      serie("lundi", "2026-10-25T23:30:00Z", "squat", 100, 5),
    ];
    const [courante, avant] = semainesDuSuivi(series, CATALOGUE_DU_CODE, { ...OPTIONS, aujourdHui: "2026-10-28", semaines: 2 });
    expect(avant).toMatchObject({ lundi: "2026-10-19", seances: 1 });
    expect(courante).toMatchObject({ lundi: "2026-10-26", seances: 1 });
  });

  it("une série hors des semaines demandées est ignorée", () => {
    const series = [serie("vieille", "2026-01-05T09:00:00Z", "squat", 100, 5)];
    const semaines = semainesDuSuivi(series, catalogue, { ...OPTIONS, semaines: 2 });
    expect(semaines.map((s) => s.seances)).toEqual([0, 0]);
  });
});

describe("progression d'un exercice", () => {
  const squat = CATALOGUE_DU_CODE.get("squat") as Exercice;
  const gainage = CATALOGUE_DU_CODE.get("gainage-planche") as Exercice;

  it("une ligne par séance, la plus récente d'abord, avec meilleure charge, e1RM, écart et record", () => {
    const series = [
      serie("s3", "2026-12-08T09:00:00Z", "squat", 100, 6),
      serie("s1", "2026-11-24T09:00:00Z", "squat", 100, 5),
      serie("s1", "2026-11-24T09:03:00Z", "squat", 90, 8),
      serie("s2", "2026-12-01T09:00:00Z", "squat", 100, 8),
    ];
    const points = progressionExercice(series, squat, PARIS);
    expect(points.map((p) => p.jour)).toEqual(["2026-12-08", "2026-12-01", "2026-11-24"]);
    expect(points[2]).toMatchObject({ series: 2, meilleureChargeKg: 100, ecart: null, record: false });
    expect(points[2]?.e1rmKg).toBeCloseTo(100 * (1 + 5 / 30), 5);
    expect(points[2]?.meilleureSerie).toEqual({ chargeKg: 100, reps: 5 });
    expect(points[1]?.e1rmKg).toBeCloseTo(100 * (1 + 8 / 30), 5);
    expect(points[1]).toMatchObject({ record: true, part: 1 });
    expect(points[1]?.ecart).toBeCloseTo(100 * (3 / 30), 5);
    expect(points[0]?.ecart).toBeCloseTo(-100 * (2 / 30), 5);
    expect(points[0]).toMatchObject({ record: false });
    expect(points[0]?.part).toBeCloseTo((100 * 1.2) / (100 * (1 + 8 / 30)), 5);
  });

  it("à valeur égale le record reste à la première séance qui l'a atteint", () => {
    const series = [serie("s1", "2026-11-24T09:00:00Z", "squat", 100, 5), serie("s2", "2026-12-01T09:00:00Z", "squat", 100, 5)];
    expect(progressionExercice(series, squat, PARIS).map((p) => p.record)).toEqual([false, true]);
  });

  it("au-delà de 12 répétitions l'e1RM n'est pas estimé : la charge reste visible, aucun record", () => {
    const [point] = progressionExercice([serie("s1", "2026-12-01T09:00:00Z", "squat", 60, 15)], squat, PARIS);
    expect(point).toMatchObject({ meilleureChargeKg: 60, e1rmKg: null, meilleureSerie: null, record: false, part: 0, ecart: null });
  });

  it("une séance sans mesure ne casse pas l'écart de ses voisines", () => {
    const series = [
      serie("s1", "2026-11-24T09:00:00Z", "squat", 100, 5),
      serie("s2", "2026-12-01T09:00:00Z", "squat", 60, 15),
      serie("s3", "2026-12-08T09:00:00Z", "squat", 100, 6),
    ];
    expect(progressionExercice(series, squat, PARIS).map((p) => p.ecart)).toEqual([null, null, null]);
  });

  it("un exercice en secondes suit la tenue la plus longue, sans e1RM", () => {
    const series = [
      serie("s1", "2026-11-24T09:00:00Z", "gainage-planche", 0, 45),
      serie("s1", "2026-11-24T09:05:00Z", "gainage-planche", 0, 50),
      serie("s2", "2026-12-01T09:00:00Z", "gainage-planche", 0, 60),
    ];
    const points = progressionExercice(series, gainage, PARIS);
    expect(points[0]).toMatchObject({ dureeMaxS: 60, e1rmKg: null, ecart: 10, record: true, part: 1 });
    expect(points[1]).toMatchObject({ dureeMaxS: 50, series: 2 });
  });

  it("aucune série : aucune ligne ; le jour d'une séance suit le fuseau du compte", () => {
    expect(progressionExercice([], squat, PARIS)).toEqual([]);
    const tard = [serie("s1", "2026-12-01T23:30:00Z", "squat", 100, 5)];
    expect(progressionExercice(tard, squat, PARIS)[0]?.jour).toBe("2026-12-02");
    expect(progressionExercice(tard, squat, "UTC")[0]?.jour).toBe("2026-12-01");
  });
});
