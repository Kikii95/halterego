import { describe, expect, it } from "vitest";
import { RATTRAPAGE } from "@/core/constants";
import { CATALOGUE_DU_CODE, planJour, programme, rangerEnPlus, suiviExercice, preremplissage, progressionPrevue, planEnPlus, exerciceEnPlus } from "@/lib/training";
import { carnet, etapesDe, etatInitial, serieAFaire, type SerieCarnet } from "@/lib/training/carnet";

const jour = programme("full-body-3")?.jours[0];
const plan = jour ? planJour(jour, new Map()) : [];
const squat = plan[0];
const serie = (position: number, numero: number, extra: Partial<SerieCarnet> = {}): SerieCarnet => ({
  id: `s-${position}-${numero}`,
  exerciceId: plan[position]?.exerciceId ?? "rowing-barre",
  position,
  numero,
  chargeKg: 100,
  reps: 8,
  faiteA: "2026-12-10T18:00:00.000Z",
  ...extra,
});

describe("suivi prévu / fait / manquant / en plus", () => {
  it("compte les séries manquantes sur ce qui était prévu", () => {
    expect(suiviExercice({ series: 3 }, [serie(0, 1)])).toEqual({ prevues: 3, faites: 1, manquantes: 2, enPlus: 0 });
  });
  it("une série au-delà du prévu est en plus, des reps au-delà de la fourchette ne le sont pas", () => {
    expect(suiviExercice({ series: 3 }, [1, 2, 3, 4])).toEqual({ prevues: 3, faites: 4, manquantes: 0, enPlus: 1 });
    expect(suiviExercice({ series: 3 }, [serie(0, 1, { reps: 30 })]).enPlus).toBe(0);
  });
  it("un exercice ajouté hors programme n'a rien de prévu : tout est en plus", () => {
    const rowing = CATALOGUE_DU_CODE.get("rowing-barre");
    const ajoute = rowing && planEnPlus(rowing, plan.length);
    expect(ajoute).toMatchObject({ series: 0, reposS: 0, zone: RATTRAPAGE.ZONE_EN_PLUS, position: plan.length });
    expect(suiviExercice(ajoute ?? { series: 0 }, [serie(plan.length, 1)])).toMatchObject({ prevues: 0, manquantes: 0, enPlus: 1 });
    expect(exerciceEnPlus(plan.length, plan.length)).toBe(true);
    expect(exerciceEnPlus(plan.length - 1, plan.length)).toBe(false);
  });
  it("la progression ne compte que les séries prévues", () => {
    const series = [serie(0, 1), serie(0, 2), serie(0, 3), serie(0, 4), serie(1, 1)];
    const { faites, prevues } = progressionPrevue(plan, series);
    expect(faites).toBe(4);
    expect(prevues).toBe(plan.reduce((n, e) => n + e.series, 0));
  });
});

describe("préremplissage de la série manquante", () => {
  it("reprend la charge de la dernière série faite et les reps proposées", () => {
    if (!squat) throw new Error("plan vide");
    expect(preremplissage(squat, [serie(0, 1, { chargeKg: 92.5 })])).toEqual({ chargeKg: 92.5, reps: squat.proposition.repsCible });
  });
  it("sans série faite : la charge proposée, la même que la séance en salle", () => {
    if (!squat) throw new Error("plan vide");
    const etat = etatInitial(plan);
    expect(preremplissage(squat, [])).toMatchObject({ chargeKg: serieAFaire(etat)?.chargeKg, reps: serieAFaire(etat)?.reps });
  });
});

describe("l'en plus d'une séance relue", () => {
  it("retrouve les exercices hors journée et resserre leurs positions", () => {
    const n = plan.length;
    const series = [serie(0, 1), serie(n + 2, 1, { exerciceId: "rowing-barre" }), serie(n + 2, 2, { exerciceId: "rowing-barre" }), serie(n + 5, 1, { exerciceId: "dips" })];
    const r = rangerEnPlus(n, series, CATALOGUE_DU_CODE);
    expect(r.exercices.map((e) => [e.exerciceId, e.position])).toEqual([["rowing-barre", n], ["dips", n + 1]]);
    expect(r.series.map((s) => s.position)).toEqual([0, n, n, n + 1]);
  });
  it("ignore un exercice qui n'est plus au catalogue", () => {
    expect(rangerEnPlus(2, [serie(3, 1, { exerciceId: "inconnu" })], CATALOGUE_DU_CODE)).toEqual({ exercices: [], series: [] });
  });
});

describe("carnet en rattrapage", () => {
  it("ajouter un exercice affiche son étape, et une série en plus n'enchaîne pas sur la suite", () => {
    const rowing = CATALOGUE_DU_CODE.get("rowing-barre");
    if (!rowing) throw new Error("catalogue");
    const ajoute = carnet(etatInitial(plan), { type: "ajouterExercice", exercice: planEnPlus(rowing, plan.length) });
    expect(ajoute.courant).toBe(etapesDe(ajoute).length - 1);
    const prochaine = serieAFaire(ajoute);
    expect(prochaine).toMatchObject({ position: plan.length, numero: 1 });
    const apres = carnet(ajoute, { type: "valider", serie: serie(plan.length, 1), maintenant: 0 });
    expect(apres.courant).toBe(ajoute.courant);
  });
});
