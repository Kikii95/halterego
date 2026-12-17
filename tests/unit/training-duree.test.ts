import { describe, expect, it } from "vitest";
import { ENTRAINEMENT } from "@/core/constants";
import {
  catalogueAvec,
  planJour,
  proposer,
  reposS,
  volumeJour,
  type Creneau,
  type Exercice,
  type JourProgramme,
  type SerieNotee,
} from "@/lib/training";

const GAINAGE: Creneau = { exerciceId: "gainage-planche", series: 3, repsMin: 30, repsMax: 60 };
const secondes = (...durees: number[]): SerieNotee[] => durees.map((reps) => ({ chargeKg: 0, reps }));
const ECHAUFFEMENT: Exercice = {
  id: "carnet-warm",
  nom: "Échauffement",
  primaires: [],
  secondaires: [],
  materiel: "autre",
  polyarticulaire: false,
  aCocher: true,
};

describe("exercice en secondes (gainage)", () => {
  it("au haut de la fourchette : maintien, jamais de montée de charge", () => {
    const p = proposer(GAINAGE, secondes(60, 60, 60), ENTRAINEMENT.INCREMENT_KG["poids-du-corps"], 0, { unite: "s" });
    expect(p).toMatchObject({ motif: "maintien", chargeKg: 0, repsCible: 60 });
  });

  it("à égalité de résultat, les mêmes reps feraient monter la charge : le test casse si l'unité est ignorée", () => {
    const sansUnite = proposer(GAINAGE, secondes(60, 60, 60), ENTRAINEMENT.INCREMENT_KG["poids-du-corps"], 0);
    expect(sansUnite).toMatchObject({ motif: "monte", chargeKg: 2.5 });
  });

  it("sous le haut : la durée monte par paliers de 5 s à charge égale", () => {
    const p = proposer(GAINAGE, secondes(40, 45, 40), ENTRAINEMENT.INCREMENT_KG["poids-du-corps"], 0, { unite: "s" });
    expect(p).toMatchObject({ motif: "progresse", chargeKg: 0, repsCible: 45 });
    expect(p.etapes.at(-1)?.resultat).toBe("45 s");
  });

  it("le plan du jour porte l'unité, ne détecte aucun plateau et ne garde aucun record", () => {
    const plateau = Array.from({ length: 4 }, () => secondes(45, 45, 45));
    const historique = new Map([["gainage-planche", { derniereSeance: plateau[0] ?? [], recordE1rm: 99, seances: plateau }]]);
    const [g] = planJour({ id: "j", nom: "J", creneaux: [GAINAGE] }, historique);
    expect(g).toMatchObject({ unite: "s", recordE1rm: null, proposition: { motif: "progresse", repsCible: 50 } });
  });
});

describe("repos réglé, charge de départ, cases à cocher", () => {
  it("le repos réglé sur le créneau prime sur le repos dérivé, 0 compris", () => {
    const squat = planJour({ id: "j", nom: "J", creneaux: [{ exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10, reposS: 120 }] }, new Map());
    expect(squat[0]?.reposS).toBe(120);
    const ex = catalogueAvec([]).get("squat");
    expect(ex && reposS(ex, { exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10, reposS: 0 })).toBe(0);
  });

  it("la charge de départ du créneau remplace celle du matériel à la première séance", () => {
    const jour: JourProgramme = { id: "j", nom: "J", creneaux: [{ exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10, chargeDepartKg: 30 }] };
    expect(planJour(jour, new Map())[0]?.proposition).toMatchObject({ motif: "premiere", chargeKg: 30 });
  });

  it("une case à cocher : une série, ni repos, ni record, ni volume", () => {
    const jour: JourProgramme = { id: "j", nom: "J", creneaux: [{ exerciceId: ECHAUFFEMENT.id, series: 4, repsMin: 1, repsMax: 1 }] };
    const catalogue = catalogueAvec([ECHAUFFEMENT]);
    const historique = new Map([[ECHAUFFEMENT.id, { derniereSeance: [], recordE1rm: 50 }]]);
    expect(planJour(jour, historique, { catalogue })[0]).toMatchObject({ aCocher: true, series: 1, reposS: 0, recordE1rm: null });
    expect(volumeJour(jour, catalogue)).toEqual({});
  });
});

describe("variante « poste pris »", () => {
  const jour: JourProgramme = {
    id: "j",
    nom: "J",
    creneaux: [
      {
        exerciceId: "tirage-vertical",
        series: 3,
        repsMin: 8,
        repsMax: 12,
        variante: { exerciceId: "tractions", repsMin: 5, repsMax: 10, chargeDepartKg: 0, consigne: "Machine assistée si besoin" },
      },
    ],
  };

  it("est planifiée avec son propre historique, sa fourchette et la charge de départ de son exercice", () => {
    const historique = new Map([["tractions", { derniereSeance: [{ chargeKg: 0, reps: 6 }, { chargeKg: 0, reps: 5 }], recordE1rm: null }]]);
    const [tirage] = planJour(jour, historique);
    expect(tirage?.proposition.motif).toBe("premiere");
    expect(tirage?.variante).toMatchObject({ exerciceId: "tractions", repsMin: 5, repsMax: 10, series: 3, consigne: "Machine assistée si besoin" });
    expect(tirage?.variante?.proposition).toMatchObject({ motif: "progresse", repsCible: 6 });
    expect(tirage?.variante?.variante).toBeNull();
  });
});
