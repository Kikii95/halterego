import { describe, expect, it } from "vitest";
import {
  CATALOGUE,
  PROGRAMMES,
  bilanSeance,
  chargeDepart,
  dureeEstimeeMin,
  e1rm,
  estRecord,
  exercice,
  incrementKg,
  meilleureE1rm,
  planJour,
  prochainJour,
  proposer,
  reposS,
  volumeHebdo,
  type Creneau,
  type Muscle,
} from "@/lib/training";

// Vecteurs calculés à la main depuis les règles publiées (sources dans lib/training/*).

const BANC: Creneau = { exerciceId: "developpe-couche", series: 3, repsMin: 8, repsMax: 12 };
const ex = (id: string) => {
  const e = exercice(id);
  if (!e) throw new Error(id);
  return e;
};

describe("e1RM (Epley)", () => {
  it("100 kg × 10 = 100 × (1 + 10/30) = 133,33 kg", () => {
    expect(e1rm(100, 10)).toBeCloseTo(133.333, 3);
  });
  it("une seule rep : la charge elle-même ; zéro rep ou zéro charge : 0", () => {
    expect(e1rm(140, 1)).toBe(140);
    expect(e1rm(100, 0)).toBe(0);
    expect(e1rm(0, 8)).toBe(0);
  });
  it("les séries de plus de 12 reps ne comptent pas pour un record", () => {
    expect(meilleureE1rm([{ chargeKg: 60, reps: 20 }, { chargeKg: 80, reps: 6 }])).toBeCloseTo(96, 6);
    expect(estRecord({ chargeKg: 70, reps: 15 }, 50)).toBe(false);
  });
  it("record = strictement au-dessus du passé ; sans passé, pas de record", () => {
    expect(estRecord({ chargeKg: 90, reps: 5 }, 104)).toBe(true); // 90 × 7/6 = 105
    expect(estRecord({ chargeKg: 90, reps: 5 }, 105)).toBe(false);
    expect(estRecord({ chargeKg: 90, reps: 5 }, null)).toBe(false);
  });
});

describe("double progression", () => {
  it("première fois : charge de départ, bas de la fourchette", () => {
    const p = proposer(BANC, [], 2.5, 20);
    expect(p).toMatchObject({ chargeKg: 20, repsCible: 8, motif: "premiere" });
  });
  it("toutes les séries au haut (12) : +2,5 kg et retour à 8", () => {
    const p = proposer(BANC, [{ chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 12 }], 2.5, 20);
    expect(p).toMatchObject({ chargeKg: 82.5, repsCible: 8, motif: "monte" });
    expect(p.etapes.at(-2)?.formule).toBe("80 + 2,5");
  });
  it("pas toutes au haut : même charge, une rep de plus que la plus faible", () => {
    const p = proposer(BANC, [{ chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 10 }, { chargeKg: 80, reps: 9 }], 2.5, 20);
    expect(p).toMatchObject({ chargeKg: 80, repsCible: 10, motif: "progresse" });
  });
  it("au haut mais une série manquante : on ne monte pas", () => {
    const p = proposer(BANC, [{ chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 12 }], 2.5, 20);
    expect(p).toMatchObject({ chargeKg: 80, repsCible: 12, motif: "progresse" });
  });
  it("les échauffements plus légers sont ignorés", () => {
    const p = proposer(BANC, [{ chargeKg: 40, reps: 8 }, { chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 12 }, { chargeKg: 80, reps: 12 }], 2.5, 20);
    expect(p.chargeKg).toBe(82.5);
  });
  it("sous le bas de la fourchette : même charge, objectif le bas", () => {
    const p = proposer(BANC, [{ chargeKg: 85, reps: 7 }, { chargeKg: 85, reps: 6 }, { chargeKg: 85, reps: 5 }], 2.5, 20);
    expect(p).toMatchObject({ chargeKg: 85, repsCible: 8, motif: "consolide" });
  });
});

describe("matériel, repos, départ", () => {
  it("pas de charge : barre 2,5 · haltères 2 · machine poly 5, isolation 2,5", () => {
    expect(incrementKg(ex("squat"))).toBe(2.5);
    expect(incrementKg(ex("curl-halteres"))).toBe(2);
    expect(incrementKg(ex("presse-cuisses"))).toBe(5);
    expect(incrementKg(ex("leg-extension"))).toBe(2.5);
  });
  it("départ : barre vide, lest nul, sinon à choisir", () => {
    expect(chargeDepart(ex("squat"))).toBe(20);
    expect(chargeDepart(ex("tractions"))).toBe(0);
    expect(chargeDepart(ex("curl-halteres"))).toBeNull();
  });
  it("repos : 3 min lourd, 2 min 30 polyarticulaire, 90 s isolation", () => {
    expect(reposS(ex("squat"), { ...BANC, repsMin: 6 })).toBe(180);
    expect(reposS(ex("squat"), BANC)).toBe(150);
    expect(reposS(ex("curl-halteres"), BANC)).toBe(90);
  });
});

describe("programmes", () => {
  const MAJEURS: Muscle[] = ["pectoraux", "dos", "epaules", "quadriceps", "ischios", "fessiers", "biceps", "triceps"];
  it("chaque créneau vise un exercice du catalogue, aux identifiants uniques", () => {
    expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(CATALOGUE.length);
    for (const p of PROGRAMMES) for (const j of p.jours) for (const c of j.creneaux) expect(exercice(c.exerciceId)).toBeDefined();
  });
  it.each(PROGRAMMES.map((p) => [p.id, p] as const))("%s : 10 à 20 séries par semaine sur chaque grand muscle", (_id, p) => {
    const volume = volumeHebdo(p);
    for (const m of MAJEURS) {
      expect(volume[m] ?? 0, m).toBeGreaterThanOrEqual(10);
      expect(volume[m] ?? 0, m).toBeLessThanOrEqual(20);
    }
  });
  it("rotation : la journée suivante, en boucle, la première si rien n'est fait", () => {
    const fb = PROGRAMMES[0]!;
    expect(prochainJour(fb, null).id).toBe("a");
    expect(prochainJour(fb, "a").id).toBe("b");
    expect(prochainJour(fb, "c").id).toBe("a");
    expect(prochainJour(fb, "inconnu").id).toBe("a");
  });
  it("durée : séries × (40 s + repos), sans le dernier repos", () => {
    const jour = { id: "t", nom: "T", creneaux: [{ exerciceId: "curl-halteres", series: 2, repsMin: 10, repsMax: 15 }] };
    const plan = planJour(jour, new Map());
    expect(dureeEstimeeMin(plan)).toBe(Math.round((2 * (40 + 90) - 90) / 60));
  });
});

describe("bilan de séance", () => {
  it("durée, séries, charge totale et record", () => {
    const series = [
      { exerciceId: "squat", position: 0, chargeKg: 100, reps: 5, faiteA: "2026-10-21T18:10:00Z" },
      { exerciceId: "squat", position: 0, chargeKg: 100, reps: 6, faiteA: "2026-10-21T18:14:00Z" },
    ];
    const b = bilanSeance("2026-10-21T18:00:00Z", "2026-10-21T18:45:00Z", series, new Map([["squat", 110]]));
    expect(b).toMatchObject({ dureeMin: 45, nbSeries: 2, tonnageKg: 1100, records: 1 });
    expect(b.lignes[0]?.meilleureE1rm).toBeCloseTo(120, 6);
  });
  it("sans fin connue, la durée s'arrête à la dernière série", () => {
    const series = [{ exerciceId: "squat", position: 0, chargeKg: 60, reps: 8, faiteA: "2026-10-21T18:30:00Z" }];
    expect(bilanSeance("2026-10-21T18:00:00Z", null, series, new Map()).dureeMin).toBe(30);
  });
});
