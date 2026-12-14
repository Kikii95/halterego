import { describe, expect, it } from "vitest";
import { echelleNette } from "@/components/suivi/echelle-nette";
import {
  echelleSeries,
  etatSemaine,
  libelleSemaine,
  libelleZone,
  lectureSeances,
  partSur,
  pointsDeSemaine,
  semaineVide,
  semainesTenues,
} from "@/components/suivi/echelles";
import type { SemaineSuivi } from "@/lib/training";

const REPERE = { min: 10, max: 20 };
const semaine = (seances: number, prevues: number, lundi = "2026-12-07"): SemaineSuivi => ({
  lundi,
  seances,
  prevues,
  series: 0,
  tonnage: 0,
  part: 0,
  muscles: [],
});

describe("échelle des séries par muscle", () => {
  it("s'arrête au repère majoré de moitié et place la bande au milieu du rail", () => {
    const e = echelleSeries([4, 12], REPERE);
    expect(e.plafond).toBe(30);
    expect(e.bande.debut).toBeCloseTo(10 / 30);
    expect(e.bande.fin).toBeCloseTo(20 / 30);
  });

  it("monte avec le muscle le plus chargé quand il dépasse le plafond", () => {
    expect(echelleSeries([42], REPERE).plafond).toBe(42);
  });

  it("borne la part d'un muscle entre 0 et 1", () => {
    expect(partSur(15, 30)).toBe(0.5);
    expect(partSur(99, 30)).toBe(1);
    expect(partSur(-1, 30)).toBe(0);
    expect(partSur(5, 0)).toBe(0);
  });

  it("dit la zone en mots, jamais en couleur seule", () => {
    expect(libelleZone("sous")).toBe("sous le repère");
    expect(libelleZone("dans")).toBe("dans le repère");
    expect(libelleZone("au-dessus")).toBe("au-dessus du repère");
  });
});

describe("semaines passées", () => {
  it("juge une semaine finie sur les jours prévus, la courante jamais", () => {
    expect(etatSemaine(semaine(1, 4), true)).toBe("en cours");
    expect(etatSemaine(semaine(4, 4), false)).toBe("tenue");
    expect(etatSemaine(semaine(5, 4), false)).toBe("tenue");
    expect(etatSemaine(semaine(3, 4), false)).toBe("non tenue");
    expect(etatSemaine(semaine(3, 0), false)).toBe("sans planning");
  });

  it("compte les semaines tenues sur les seules semaines finies", () => {
    const semaines = [semaine(1, 3), semaine(3, 3), semaine(2, 3), semaine(3, 3)];
    expect(semainesTenues(semaines)).toEqual({ tenues: 2, finies: 3 });
    expect(semainesTenues([semaine(2, 3)])).toEqual({ tenues: 0, finies: 0 });
  });

  it("nomme la semaine courante et les autres par leur lundi", () => {
    expect(libelleSemaine("2026-12-14", true)).toBe("Cette semaine");
    expect(libelleSemaine("2026-12-07", false)).toBe("Sem. du 7 déc.");
  });

  it("écrit les séances faites contre les prévues, ou seules sans planning", () => {
    expect(lectureSeances(semaine(3, 4))).toBe("3 sur 4");
    expect(lectureSeances(semaine(2, 0))).toBe("2");
  });

  it("dessine une case par séance prévue ou faite", () => {
    expect(pointsDeSemaine(semaine(2, 4))).toEqual([true, true, false, false]);
    expect(pointsDeSemaine(semaine(5, 4))).toEqual([true, true, true, true, true]);
    expect(pointsDeSemaine(semaine(0, 0))).toEqual([]);
  });

  it("reconnaît une période sans aucune séance", () => {
    expect(semaineVide([semaine(0, 3), semaine(0, 3)])).toBe(true);
    expect(semaineVide([semaine(0, 3), semaine(1, 3)])).toBe(false);
  });
});

describe("échelle à pas ronds", () => {
  it("enveloppe les valeurs avec des graduations rondes", () => {
    const e = echelleNette(82.5, 97);
    expect(e.bas).toBeLessThanOrEqual(82.5);
    expect(e.haut).toBeGreaterThanOrEqual(97);
    expect(e.graduations.length).toBeLessThanOrEqual(6);
    e.graduations.forEach((g, i) => expect(g).toBeCloseTo(e.bas + i * e.pas));
    expect([1, 2, 5, 10, 20, 50].includes(e.pas)).toBe(true);
  });

  it("garde une échelle lisible quand toutes les valeurs sont égales", () => {
    const e = echelleNette(60, 60);
    expect(e.haut).toBeGreaterThan(e.bas);
    expect(e.bas).toBeLessThan(60);
    expect(e.haut).toBeGreaterThan(60);
  });

  it("ne descend jamais sous zéro (secondes tenues)", () => {
    expect(echelleNette(5, 12).bas).toBeGreaterThanOrEqual(0);
  });
});
