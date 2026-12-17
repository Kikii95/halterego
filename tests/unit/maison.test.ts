import { describe, expect, it } from "vitest";
import { aUneVersionMaison, jourDuLieu, planJour, proposer, type Creneau, type JourProgramme } from "@/lib/training";

const TRACTIONS: Creneau = { exerciceId: "tractions", series: 3, repsMin: 6, repsMax: 10 };
const ROWING: Creneau = { exerciceId: "rowing-barre", series: 4, repsMin: 6, repsMax: 10 };
const JOUR: JourProgramme = { id: "dos", nom: "Dos", creneaux: [ROWING], maison: [TRACTIONS, { ...TRACTIONS, exerciceId: "pompes" }] };
const SANS: JourProgramme = { id: "dos", nom: "Dos", creneaux: [ROWING] };
const PLEIN_HAUT = [10, 10, 10].map((reps) => ({ chargeKg: 0, reps }));

describe("version maison d'une journée", () => {
  it("reconnaît une journée qui en a une, pas une liste vide ni absente", () => {
    expect(aUneVersionMaison(JOUR)).toBe(true);
    expect(aUneVersionMaison(SANS)).toBe(false);
    expect(aUneVersionMaison({ ...SANS, maison: null })).toBe(false);
    expect(aUneVersionMaison({ ...SANS, maison: [] })).toBe(false);
  });

  it("jourDuLieu rend la salle telle quelle, ou les créneaux maison sous le même id et le même nom", () => {
    expect(jourDuLieu(JOUR, false)).toBe(JOUR);
    const maison = jourDuLieu(JOUR, true);
    expect(maison).toMatchObject({ id: "dos", nom: "Dos" });
    expect(maison.creneaux.map((c) => c.exerciceId)).toEqual(["tractions", "pompes"]);
  });

  it("refuse le lieu maison sur une journée sans version maison (erreur typée)", () => {
    expect(() => jourDuLieu(SANS, true)).toThrowError(expect.objectContaining({ code: "validation_error" }));
  });
});

describe("progression à la maison", () => {
  it("poids du corps sans lest au haut de la fourchette : maintien, jamais +2,5 kg", () => {
    const p = proposer(TRACTIONS, PLEIN_HAUT, 2.5, 0, { sansLest: true });
    expect(p).toMatchObject({ motif: "maintien", chargeKg: 0, repsCible: 10 });
    expect(p.etapes.map((e) => e.formule).join(" ")).toContain("sans lest");
  });

  it("la même série en salle monte de 2,5 kg, et avec un lest à la maison la règle normale s'applique", () => {
    expect(proposer(TRACTIONS, PLEIN_HAUT, 2.5, 0)).toMatchObject({ motif: "monte", chargeKg: 2.5 });
    const lestees = PLEIN_HAUT.map((s) => ({ ...s, chargeKg: 5 }));
    expect(proposer(TRACTIONS, lestees, 2.5, 0, { sansLest: true })).toMatchObject({ motif: "monte", chargeKg: 7.5 });
  });

  it("sous le haut de la fourchette, la maison progresse en reps comme la salle", () => {
    const p = proposer(TRACTIONS, [8, 7, 7].map((reps) => ({ chargeKg: 0, reps })), 2.5, 0, { sansLest: true });
    expect(p).toMatchObject({ motif: "progresse", repsCible: 8 });
  });

  it("planJour maison : maintien sur les tractions à 0 kg, pas de plateau même sur trois séances identiques", () => {
    const seance = [8, 8, 8].map((reps) => ({ chargeKg: 0, reps }));
    const historique = new Map([["tractions", { derniereSeance: seance, recordE1rm: null, seances: [seance, seance, seance] }]]);
    const maison = planJour(jourDuLieu(JOUR, true), historique, { maison: true });
    expect(maison[0]?.proposition.motif).toBe("progresse");
    const haut = new Map([["tractions", { derniereSeance: PLEIN_HAUT, recordE1rm: null }]]);
    expect(planJour(jourDuLieu(JOUR, true), haut, { maison: true })[0]?.proposition.motif).toBe("maintien");
    expect(planJour({ ...SANS, creneaux: [TRACTIONS] }, haut)[0]?.proposition.motif).toBe("monte");
  });
});
