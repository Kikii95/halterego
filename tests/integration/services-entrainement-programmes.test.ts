import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Programmes et exercices personnels sur un vrai Postgres en mémoire : écriture validée, relecture, rejeu, isolation.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { PROGRAMME_PERSO } = await import("@/core/constants");
const { CATALOGUE, PROGRAMMES, exercice } = await import("@/lib/training");
const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const programmes = await import("@/lib/server/services/programmes.service");

const GAINAGE = {
  id: "perso-gainage-lest",
  nom: "Gainage lesté",
  primaires: ["abdominaux"],
  materiel: "poids-du-corps",
  polyarticulaire: false,
  unite: "s",
};
const ECHAUFFEMENT = { id: "carnet-echauf", nom: "Échauffement", primaires: ["epaules"], materiel: "autre", polyarticulaire: false, aCocher: true };
const creneau = (exerciceId: string, repsMin = 6, repsMax = 10) => ({ exerciceId, series: 3, repsMin, repsMax });
const PROGRAMME = {
  id: "perso-haut",
  nom: "Haut du corps",
  description: "Programme fictif",
  seancesParSemaine: 2,
  jours: [
    { jourId: "push", nom: "Push", creneaux: [creneau("developpe-couche"), creneau("perso-gainage-lest", 30, 60), creneau("carnet-echauf", 1, 1)] },
    { jourId: "pull", nom: "Pull", creneaux: [{ ...creneau("tractions"), superset: "A", variante: { exerciceId: "tirage-vertical" } }] },
  ],
};

let moi: string;
let autre: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
});

afterAll(async () => {
  await testDb.close();
});

describe("exercices personnels", () => {
  it("écrits puis relus dans le catalogue du compte, à côté de ceux du code", async () => {
    expect(await programmes.ecrireExercicesPerso(moi, [GAINAGE, ECHAUFFEMENT])).toEqual({ crees: 2, existants: 0 });
    const catalogue = await programmes.catalogueDuCompte(moi);
    expect(exercice("perso-gainage-lest", catalogue)).toMatchObject({ nom: "Gainage lesté", unite: "s", secondaires: [], aCocher: false });
    expect(exercice("carnet-echauf", catalogue)).toMatchObject({ aCocher: true, unite: "reps", materiel: "autre" });
    expect(exercice("squat", catalogue)?.nom).toBe("Squat");
    expect(catalogue.size).toBe(CATALOGUE.length + 2);
  });

  it("rejoués sans doublon, et l'exercice déjà présent n'est jamais réécrit", async () => {
    const rejeu = await programmes.ecrireExercicesPerso(moi, [{ ...GAINAGE, nom: "Autre nom" }]);
    expect(rejeu).toEqual({ crees: 0, existants: 1 });
    const catalogue = await programmes.catalogueDuCompte(moi);
    expect(exercice("perso-gainage-lest", catalogue)?.nom).toBe("Gainage lesté");
    expect(catalogue.size).toBe(CATALOGUE.length + 2);
  });

  it("restent le catalogue de leur compte : l'autre ne les voit pas", async () => {
    const catalogue = await programmes.catalogueDuCompte(autre);
    expect(exercice("perso-gainage-lest", catalogue)).toBeUndefined();
    expect(catalogue.size).toBe(CATALOGUE.length);
  });

  it("refusent un identifiant du code, un muscle inconnu, un matériel inconnu, aucun muscle", async () => {
    const refus = { code: "validation_error" };
    await expect(programmes.ecrireExercicesPerso(moi, [{ ...GAINAGE, id: "squat" }])).rejects.toMatchObject(refus);
    await expect(programmes.ecrireExercicesPerso(moi, [{ ...GAINAGE, id: "perso-x", primaires: ["cou"] }])).rejects.toMatchObject(refus);
    await expect(programmes.ecrireExercicesPerso(moi, [{ ...GAINAGE, id: "perso-x", materiel: "ressort" }])).rejects.toMatchObject(refus);
    await expect(programmes.ecrireExercicesPerso(moi, [{ ...GAINAGE, id: "perso-x", primaires: [] }])).rejects.toMatchObject(refus);
    await expect(programmes.ecrireExercicesPerso(moi, "pas une liste")).rejects.toMatchObject(refus);
  });

  it("un lot invalide n'écrit rien : la validation précède toute écriture", async () => {
    const lot = [{ ...GAINAGE, id: "perso-valide" }, { ...GAINAGE, id: "squat" }];
    await expect(programmes.ecrireExercicesPerso(moi, lot)).rejects.toMatchObject({ code: "validation_error" });
    expect(exercice("perso-valide", await programmes.catalogueDuCompte(moi))).toBeUndefined();
  });
});

describe("programmes personnels", () => {
  it("écrit puis relu avec ses journées, ses créneaux et sa variante", async () => {
    expect(await programmes.ecrireProgrammePerso(moi, PROGRAMME)).toBe(true);
    const lu = await programmes.programmeDuCompte(moi, "perso-haut");
    expect(lu).toMatchObject({ id: "perso-haut", nom: "Haut du corps", seancesParSemaine: 2 });
    expect(lu?.jours.map((j) => j.id)).toEqual(["push", "pull"]);
    expect(lu?.jours[0]?.creneaux.map((c) => c.exerciceId)).toEqual(["developpe-couche", "perso-gainage-lest", "carnet-echauf"]);
    expect(lu?.jours[1]?.creneaux[0]).toMatchObject({ superset: "A", variante: { exerciceId: "tirage-vertical" } });
  });

  it("rejoué : un seul programme, et le texte déjà présent gagne", async () => {
    expect(await programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, nom: "Écrasé ?" })).toBe(false);
    expect((await programmes.programmeDuCompte(moi, "perso-haut"))?.nom).toBe("Haut du corps");
    const tous = await programmes.programmesDuCompte(moi);
    expect(tous.filter((p) => p.id === "perso-haut")).toHaveLength(1);
    expect(tous).toHaveLength(PROGRAMMES.length + 1);
  });

  it("un programme du code se résout sans table, un inconnu rend null, un autre compte ne voit pas le perso", async () => {
    expect((await programmes.programmeDuCompte(autre, "full-body-3"))?.nom).toBe("Full body");
    expect(await programmes.programmeDuCompte(moi, "perso-inconnu")).toBeNull();
    expect(await programmes.programmeDuCompte(autre, "perso-haut")).toBeNull();
  });

  it("refuse un exercice absent du catalogue du compte, même s'il existe chez un autre", async () => {
    const chezAutre = { ...PROGRAMME, id: "perso-chez-autre" };
    await expect(programmes.ecrireProgrammePerso(autre, chezAutre)).rejects.toMatchObject({
      code: "validation_error",
      message: "Exercice inconnu : perso-gainage-lest",
    });
    expect(await programmes.programmeDuCompte(autre, "perso-chez-autre")).toBeNull();
  });

  it("refuse l'exercice inconnu d'une variante", async () => {
    const jours = [{ jourId: "a", nom: "A", creneaux: [{ ...creneau("squat"), variante: { exerciceId: "carnet-fantome" } }] }];
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-variante", jours })).rejects.toMatchObject({
      message: "Exercice inconnu : carnet-fantome",
    });
  });

  it("refuse un identifiant sans préfixe, des journées en double, des bornes dépassées", async () => {
    const refus = { code: "validation_error" };
    const un = (creneaux: unknown[], jourId = "a") => [{ jourId, nom: "A", creneaux }];
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "full-body-3" })).rejects.toMatchObject(refus);
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: PROGRAMME_PERSO.PREFIXE_PERSO })).rejects.toMatchObject(refus);
    const doublon = [...un([creneau("squat")]), ...un([creneau("squat")])];
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-d", jours: doublon })).rejects.toMatchObject(refus);
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-d", jours: [] })).rejects.toMatchObject(refus);
    const inverse = un([creneau("squat", 12, 6)]);
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-d", jours: inverse })).rejects.toMatchObject(refus);
    const trop = un(Array.from({ length: PROGRAMME_PERSO.CRENEAUX_MAX + 1 }, () => creneau("squat")));
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-d", jours: trop })).rejects.toMatchObject(refus);
    await expect(programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-d", seancesParSemaine: 8 })).rejects.toMatchObject(refus);
  });

  it("les identifiants personnels ne croisent jamais ceux du code", () => {
    const prefixes = [PROGRAMME_PERSO.PREFIXE_PERSO, PROGRAMME_PERSO.PREFIXE_CARNET];
    const duCode = [...CATALOGUE.map((e) => e.id), ...PROGRAMMES.map((p) => p.id)];
    expect(duCode.filter((id) => prefixes.some((p) => id.startsWith(p)))).toEqual([]);
  });
});
