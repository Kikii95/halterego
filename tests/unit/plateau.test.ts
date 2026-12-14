import { describe, expect, it } from "vitest";
import { detecterPlateau, planJour, proposerSemaineAllegee, seanceAllegee, seriesSemaineAllegee, type SerieNotee } from "@/lib/training";

const s = (chargeKg: number, ...reps: number[]): SerieNotee[] => reps.map((r) => ({ chargeKg, reps: r }));
const CRENEAU = { exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10 };

describe("plateau", () => {
  it("des reps qui montent à charge égale : pas de plateau", () => {
    const p = detecterPlateau([s(80, 6, 6, 6), s(80, 7, 6, 6), s(80, 7, 7, 6), s(80, 7, 7, 7)]);
    expect(p).toMatchObject({ seancesSansGain: 0, enPlateau: false });
  });
  it("3 séances sans gain de charge, de reps ni d'e1RM : plateau", () => {
    const p = detecterPlateau([s(80, 8, 8, 7), s(80, 8, 7, 7), s(80, 8, 8, 7), s(80, 7, 7, 7)]);
    expect(p).toMatchObject({ seancesSansGain: 3, enPlateau: true, chargeTravail: 80 });
  });
  it("un gain d'e1RM sur une série remet le compte à zéro", () => {
    const p = detecterPlateau([s(80, 8, 8, 7), s(80, 8, 7, 7), s(80, 8, 8, 7), s(80, 9, 7, 6)]);
    expect(p.seancesSansGain).toBe(0);
  });
  it("une charge de travail retombée sous 95 % : nouveau départ, le compte repart de là", () => {
    const p = detecterPlateau([s(80, 8, 8, 7), s(80, 8, 7, 7), s(80, 8, 8, 7), s(80, 7, 7, 7), s(72.5, 10, 10, 10), s(72.5, 10, 10, 10)]);
    expect(p).toMatchObject({ seancesSansGain: 1, enPlateau: false });
  });
  it("moins de 4 séances : jamais de plateau", () => {
    expect(detecterPlateau([s(80, 8), s(80, 8), s(80, 8)]).enPlateau).toBe(false);
    expect(detecterPlateau([]).chargeTravail).toBeNull();
  });
});

describe("allègements", () => {
  it("séance allégée : charge × 0,9 arrondie au pas inférieur, haut de la fourchette", () => {
    const p = seanceAllegee(CRENEAU, { seancesSansGain: 3, enPlateau: true, chargeTravail: 82.5, meilleureE1rm: 104 }, 2.5);
    expect(p).toMatchObject({ chargeKg: 72.5, repsCible: 10, motif: "allege" });
    expect(p.etapes[1]?.formule).toBe("82,5 × 0,9, au pas de 2,5 kg");
  });
  it("le plan du jour allège l'exercice en plateau, et seulement lui", () => {
    const jour = { id: "t", nom: "T", creneaux: [CRENEAU, { exerciceId: "developpe-couche", series: 3, repsMin: 6, repsMax: 10 }] };
    const plateau = [s(80, 8, 8, 7), s(80, 8, 7, 7), s(80, 8, 8, 7), s(80, 7, 7, 7)];
    const historique = new Map([["squat", { derniereSeance: plateau.at(-1) ?? [], recordE1rm: 101, seances: plateau }]]);
    const plan = planJour(jour, historique);
    expect(plan[0]?.proposition).toMatchObject({ motif: "allege", chargeKg: 70 });
    expect(plan[1]?.proposition.motif).toBe("premiere");
  });
  it("semaine allégée : séries divisées par deux (arrondi au-dessus), charges gardées, pas d'allègement d'exercice en plus", () => {
    expect([1, 2, 3, 4, 5].map(seriesSemaineAllegee)).toEqual([1, 1, 2, 2, 3]);
    const plateau = [s(80, 8, 8, 7), s(80, 8, 7, 7), s(80, 8, 8, 7), s(80, 7, 7, 7)];
    const historique = new Map([["squat", { derniereSeance: plateau.at(-1) ?? [], recordE1rm: 101, seances: plateau }]]);
    const plan = planJour({ id: "t", nom: "T", creneaux: [CRENEAU] }, historique, { semaineAllegee: true });
    expect(plan[0]).toMatchObject({ series: 2, proposition: { motif: "progresse", chargeKg: 80 } });
  });
  it("semaine allégée proposée sur signal, avec ses raisons", () => {
    expect(proposerSemaineAllegee({ plateaux: 1, fatigue: false, semainesSansAllegement: 4 })).toEqual({ proposee: false, raisons: [] });
    expect(proposerSemaineAllegee({ plateaux: 2, fatigue: true, semainesSansAllegement: 10 }).raisons).toEqual([
      "2 exercices en plateau",
      "fatigue déclarée",
      "10 semaines d'entraînement sans semaine allégée",
    ]);
  });
});
