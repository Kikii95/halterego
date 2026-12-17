import { describe, expect, it } from "vitest";
import { CATALOGUE_DU_CODE, toursParSemaine, totalSeries, volumeCreneaux, volumeMaisonHebdo, type Programme } from "@/lib/training";

const PROGRAMME: Programme = {
  id: "p",
  nom: "P",
  description: "",
  seancesParSemaine: 4,
  jours: [
    { id: "a", nom: "A", creneaux: [{ exerciceId: "rowing-barre", series: 4, repsMin: 6, repsMax: 10 }], maison: [{ exerciceId: "pompes", series: 3, repsMin: 8, repsMax: 15 }] },
    { id: "b", nom: "B", creneaux: [{ exerciceId: "rowing-barre", series: 4, repsMin: 6, repsMax: 10 }] },
  ],
};

describe("volume prévu hors programme enregistré", () => {
  it("compte les séries d'un lieu, multipliées par les tours, sans les exercices pas encore choisis", () => {
    const v = volumeCreneaux([{ exerciceId: "rowing-barre", series: 4 }, { exerciceId: "", series: 9 }], CATALOGUE_DU_CODE, 2);
    expect(v.dos).toBe(8);
    expect(totalSeries(v)).toBeGreaterThanOrEqual(8);
  });

  it("calcule les tours par semaine, et compte une fois chaque journée si le rythme est illisible", () => {
    expect(toursParSemaine(6, 3)).toBe(2);
    expect(toursParSemaine(null, 3)).toBe(1);
    expect(toursParSemaine(0, 2)).toBe(1);
  });

  it("ne compte que les versions maison dans le volume maison", () => {
    const v = volumeMaisonHebdo(PROGRAMME, CATALOGUE_DU_CODE);
    expect(v.dos).toBeUndefined();
    expect(v.pectoraux).toBe(3 * 2);
  });
});
