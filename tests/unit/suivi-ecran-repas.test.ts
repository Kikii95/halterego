import { describe, expect, it } from "vitest";
import {
  NON_SAISI,
  libelleJourRepas,
  libelleMois,
  lectureJoursSaisis,
  lectureKcal,
  lectureMacros,
  lectureMoyenne,
  lecturePartiels,
  lectureProteines,
  moisDe,
  moisPrecedent,
  moisSuivant,
  partsKcal,
} from "@/components/suivi/lecture-repas";
import type { JourRepas } from "@/lib/nutrition";

const saisi = (jour: string, kcal: number, proteinesG = 100, macrosPartielles = false): JourRepas => ({
  jour,
  saisi: true,
  lignes: 3,
  kcal,
  proteinesG,
  macrosPartielles,
});
const vide = (jour: string): JourRepas => ({ jour, saisi: false, lignes: 0, kcal: null, proteinesG: null, macrosPartielles: false });

describe("jour non saisi", () => {
  it("ne s'écrit jamais 0", () => {
    expect(lectureKcal(vide("2026-12-08"))).toBe(NON_SAISI);
    expect(lectureProteines(vide("2026-12-08"))).toBe("–");
  });

  it("écrit les kcal arrondies, avec l'espace des milliers", () => {
    expect(lectureKcal(saisi("2026-12-08", 2140.4))).toBe("2 140");
    expect(lectureProteines(saisi("2026-12-08", 2000, 151.6))).toBe("152 g");
  });

  it("marque « ≥ » les macros d'un jour partiel, jamais celles d'un jour complet ou non saisi", () => {
    expect(lectureMacros(saisi("2026-12-08", 2000, 100, true))).toBe("≥ notés");
    expect(lectureMacros(saisi("2026-12-08", 2000))).toBe("complets");
    expect(lectureMacros(vide("2026-12-08"))).toBe("–");
  });

  it("distingue un jour saisi à zéro d'un jour non saisi", () => {
    expect(lectureKcal(saisi("2026-12-08", 0))).toBe("0");
  });

  it("n'attribue aucune barre à un jour non saisi", () => {
    expect(partsKcal([saisi("2026-12-07", 2000), vide("2026-12-08"), saisi("2026-12-09", 1000)])).toEqual([1, null, 0.5]);
    expect(partsKcal([vide("2026-12-07")])).toEqual([null]);
    expect(partsKcal([saisi("2026-12-07", 0)])).toEqual([0]);
  });
});

describe("moyenne", () => {
  it("écrit la moyenne ou un tiret quand aucun jour n'est saisi", () => {
    expect(lectureMoyenne(2150.4, "kcal")).toBe("2 150 kcal");
    expect(lectureMoyenne(null, "kcal")).toBe("–");
  });

  it("écrit le nombre de jours saisis, au singulier et au pluriel", () => {
    expect(lectureJoursSaisis({ joursSaisis: 5, joursTotal: 7 })).toBe("5 jours saisis sur 7");
    expect(lectureJoursSaisis({ joursSaisis: 1, joursTotal: 1 })).toBe("1 jour saisi sur 1");
    expect(lectureJoursSaisis({ joursSaisis: 0, joursTotal: 7 })).toBe("0 jour saisi sur 7");
    expect(lecturePartiels(2)).toBe("2 jours à macros partielles");
  });
});

describe("mois", () => {
  it("recule et avance d'un mois, à travers les années", () => {
    expect(moisPrecedent("2026-12")).toBe("2026-11");
    expect(moisPrecedent("2026-01")).toBe("2025-12");
    expect(moisSuivant("2026-11", "2026-12-14")).toBe("2026-12");
    expect(moisSuivant("2025-12", "2026-12-14")).toBe("2026-01");
  });

  it("n'avance jamais au-delà du mois d'aujourd'hui", () => {
    expect(moisSuivant("2026-12", "2026-12-14")).toBeNull();
    expect(moisDe("2026-12-14")).toBe("2026-12");
  });

  it("écrit le mois en français", () => {
    expect(libelleMois("2026-12")).toBe("décembre 2026");
    expect(libelleMois("2026-02")).toBe("février 2026");
  });

  it("nomme aujourd'hui, les autres jours par leur date courte", () => {
    expect(libelleJourRepas("2026-12-14", "2026-12-14")).toBe("Aujourd'hui");
    expect(libelleJourRepas("2026-12-13", "2026-12-14")).toBe("dim. 13 déc.");
  });
});
