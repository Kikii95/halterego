import { describe, expect, it } from "vitest";
import { ENTRAINEMENT, PROGRAMME_PERSO } from "@/core/constants";
import { isAppError } from "@/core/errors";
import {
  CATALOGUE,
  catalogueAvec,
  exerciceRequis,
  planJour,
  volumeJour,
  type Creneau,
  type Exercice,
  type JourProgramme,
} from "@/lib/training";

const PERSO: Exercice = {
  id: "perso-curl-concentre",
  nom: "Curl concentré",
  primaires: ["biceps"],
  secondaires: ["avant-bras"],
  materiel: "autre",
  polyarticulaire: false,
};
const CRENEAU: Creneau = { exerciceId: PERSO.id, series: 3, repsMin: 8, repsMax: 12 };
const JOUR: JourProgramme = { id: "j", nom: "J", creneaux: [CRENEAU, { exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10 }] };

describe("catalogue injecté", () => {
  it("un exercice hors du code mais dans le catalogue du compte n'est jamais écarté", () => {
    const plan = planJour(JOUR, new Map(), { catalogue: catalogueAvec([PERSO]) });
    expect(plan.map((e) => e.exerciceId)).toEqual([PERSO.id, "squat"]);
    expect(plan[0]).toMatchObject({ nom: "Curl concentré", materiel: "autre", incrementKg: ENTRAINEMENT.INCREMENT_KG.autre });
  });

  it("sans le catalogue du compte, l'exercice personnel lève une erreur typée au lieu de disparaître", () => {
    expect(() => planJour(JOUR, new Map())).toThrowError(/perso-curl-concentre/);
    try {
      exerciceRequis(PERSO.id, catalogueAvec([]));
      expect.unreachable();
    } catch (e) {
      expect(isAppError(e) && e.code).toBe("not_found");
    }
  });

  it("un exercice personnel suit les mêmes règles que ceux du code : première séance puis double progression", () => {
    const passe = new Map([[PERSO.id, { derniereSeance: [8, 8, 8].map((reps) => ({ chargeKg: 10, reps })), recordE1rm: null }]]);
    const [curl] = planJour({ ...JOUR, creneaux: [CRENEAU] }, passe, { catalogue: catalogueAvec([PERSO]) });
    expect(curl?.proposition).toMatchObject({ motif: "progresse", chargeKg: 10, repsCible: 9 });
  });

  it("aucun identifiant d'exercice du code ne commence par perso- ni carnet-", () => {
    for (const e of CATALOGUE) {
      expect(e.id.startsWith(PROGRAMME_PERSO.PREFIXE_PERSO)).toBe(false);
      expect(e.id.startsWith(PROGRAMME_PERSO.PREFIXE_CARNET)).toBe(false);
    }
  });

  it("les muscles secondaires de l'exercice personnel comptent dans le volume, avant-bras compris", () => {
    expect(volumeJour({ ...JOUR, creneaux: [CRENEAU] }, catalogueAvec([PERSO]))).toEqual({ biceps: 3, "avant-bras": 1.5 });
  });
});
