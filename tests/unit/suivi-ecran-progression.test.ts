import { describe, expect, it } from "vitest";
import { geometrieProgression, mesureDe } from "@/components/suivi/geometrie-progression";
import { lectureEcart, lectureSerie, phraseProgression } from "@/components/suivi/lecture-progression";
import type { PointProgression } from "@/lib/training";

const point = (jour: string, e1rmKg: number | null, extra: Partial<PointProgression> = {}): PointProgression => ({
  seanceId: jour,
  jour,
  series: 3,
  meilleureChargeKg: 80,
  meilleureSerie: e1rmKg == null ? null : { chargeKg: 80, reps: 5 },
  e1rmKg,
  dureeMaxS: null,
  ecart: null,
  part: 1,
  record: false,
  ...extra,
});

// Comme le service : la plus récente d'abord.
const POINTS = [point("2026-12-10", 100, { record: true }), point("2026-12-03", 96), point("2026-11-26", 92)];

describe("courbe de progression", () => {
  it("va de la plus ancienne à la plus récente et garde le record", () => {
    const g = geometrieProgression(POINTS);
    expect(g?.points.map((p) => p.jour)).toEqual(["2026-11-26", "2026-12-03", "2026-12-10"]);
    expect(g?.points.map((p) => p.record)).toEqual([false, false, true]);
    expect(g?.premierJour).toBe("2026-11-26");
    expect(g?.dernierJour).toBe("2026-12-10");
  });

  it("place les dates à l'échelle du temps, la valeur haute en haut", () => {
    const g = geometrieProgression(POINTS);
    const [a, b, c] = g?.points ?? [];
    expect(a?.x).toBeLessThan(b?.x ?? 0);
    expect(b?.x).toBeCloseTo(((a?.x ?? 0) + (c?.x ?? 0)) / 2);
    expect(c?.y).toBeLessThan(a?.y ?? 0);
  });

  it("centre une mesure unique et n'invente pas de trait", () => {
    const g = geometrieProgression([point("2026-12-10", 100)]);
    expect(g?.points).toHaveLength(1);
    expect(g?.points[0]?.x).toBeGreaterThan(0);
  });

  it("saute les séances sans mesure (séries au-delà de douze répétitions)", () => {
    const g = geometrieProgression([point("2026-12-10", 100), point("2026-12-03", null), point("2026-11-26", 92)]);
    expect(g?.points).toHaveLength(2);
  });

  it("ne dessine rien sans aucune mesure", () => {
    expect(geometrieProgression([])).toBeNull();
    expect(geometrieProgression([point("2026-12-10", null)])).toBeNull();
  });

  it("mesure la force estimée, ou la tenue pour un exercice en secondes", () => {
    expect(mesureDe({ e1rmKg: 100, dureeMaxS: null })).toBe(100);
    expect(mesureDe({ e1rmKg: null, dureeMaxS: 45 })).toBe(45);
    expect(mesureDe({ e1rmKg: null, dureeMaxS: null })).toBeNull();
  });

  it("trace une graduation par repère, toutes dans le cadre", () => {
    const g = geometrieProgression(POINTS);
    expect(g?.graduations.length).toBeGreaterThan(1);
    g?.graduations.forEach((l) => {
      expect(l.y).toBeGreaterThanOrEqual(0);
      expect(l.y).toBeLessThanOrEqual(240);
    });
  });
});

describe("lecture d'une progression", () => {
  it("écrit l'écart, « = » quand il est nul, rien à la première séance", () => {
    expect(lectureEcart(null)).toBe("");
    expect(lectureEcart(0)).toBe("=");
    expect(lectureEcart(0.04)).toBe("=");
    expect(lectureEcart(2.5)).toBe("+2,5");
    expect(lectureEcart(-1)).toBe("−1");
  });

  it("écrit la meilleure série en charge et reps, ou en secondes", () => {
    expect(lectureSerie({ meilleureSerie: { chargeKg: 82.5, reps: 8 }, dureeMaxS: null }, "reps")).toBe("82,5 kg × 8");
    expect(lectureSerie({ meilleureSerie: { chargeKg: 0, reps: 45 }, dureeMaxS: 45 }, "s")).toBe("45 s");
    expect(lectureSerie({ meilleureSerie: null, dureeMaxS: null }, "reps")).toBe("aucune série comptée");
  });

  it("résume la courbe en une phrase, record compris", () => {
    expect(phraseProgression(POINTS, "reps")).toBe(
      "Force max estimée de 92 kg le 26 nov. à 100 kg le 10 déc., meilleure le 10 déc. à 100 kg.",
    );
  });

  it("dit une mesure unique, et l'absence de mesure", () => {
    expect(phraseProgression([point("2026-12-10", 100)], "reps")).toBe("Une seule mesure : 100 kg (10 déc.).");
    expect(phraseProgression([], "reps")).toBe("Aucune mesure pour cet exercice.");
  });
});
