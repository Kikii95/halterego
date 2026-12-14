import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Édition des programmes et exercices personnels sur un vrai Postgres en mémoire : mise à jour, suppression refusée ou acceptée,
// programme actif, planning, et séances passées intactes.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const programmes = await import("@/lib/server/services/programmes.service");
const edition = await import("@/lib/server/services/programmes-edition.service");
const planning = await import("@/lib/server/services/planning.service");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const lecture = await import("@/lib/server/services/seance.service");
const { exercice } = await import("@/lib/training");

const MAINTENANT = new Date("2026-10-21T10:00:00.000Z");
const GAINAGE = { id: "perso-gainage", nom: "Gainage lesté", primaires: ["abdominaux"], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" };
const TRACTION = { id: "perso-traction", nom: "Traction lestée", primaires: ["dos"], materiel: "poids-du-corps", polyarticulaire: true };
const creneau = (exerciceId: string) => ({ exerciceId, series: 3, repsMin: 6, repsMax: 10 });
const PROGRAMME = {
  id: "perso-haut",
  nom: "Haut du corps",
  description: "Fictif",
  seancesParSemaine: 2,
  jours: [
    { jourId: "push", nom: "Push", creneaux: [creneau("developpe-couche"), creneau("perso-gainage")] },
    { jourId: "pull", nom: "Pull", creneaux: [creneau("tractions")] },
  ],
};
const SEANCE = "eeeeeeee-eeee-4eee-8eee-000000000001";
const SERIE = (n: number, exerciceId: string) => ({ id: `ffffffff-ffff-4fff-8fff-00000000000${n}`, exerciceId, position: 0, numero: n, chargeKg: 50, reps: 8, faiteA: "2026-10-20T17:05:00.000Z" });

let moi: string;
let autre: string;

const refus = (code: string) => expect.objectContaining({ code });
const planningDe = async (id: string) => [...(await planning.planningDuProgramme(moi, id))];

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
  await programmes.ecrireExercicesPerso(moi, [GAINAGE]);
  await programmes.ecrireProgrammePerso(moi, PROGRAMME);
  await planning.definirJourPlanning(moi, { programmeId: "perso-haut", jourSemaine: 1, jourId: "push" });
  await planning.definirJourPlanning(moi, { programmeId: "perso-haut", jourSemaine: 3, jourId: "pull" });
});

afterAll(async () => {
  await testDb.close();
});

describe("mettreAJourProgrammePerso", () => {
  it("réécrit le nom, la description, le rythme et les journées ; le planning des journées conservées reste", async () => {
    const jours = [{ jourId: "push", nom: "Poussée", creneaux: [creneau("developpe-couche")] }, { jourId: "legs", nom: "Jambes", creneaux: [creneau("squat")] }];
    await edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, nom: "Haut et jambes", description: "Remanié", seancesParSemaine: 3, jours });
    const lu = await programmes.programmeDuCompte(moi, "perso-haut");
    expect(lu).toMatchObject({ nom: "Haut et jambes", description: "Remanié", seancesParSemaine: 3 });
    expect(lu?.jours.map((j) => [j.id, j.nom])).toEqual([["push", "Poussée"], ["legs", "Jambes"]]);
    expect(await planningDe("perso-haut")).toEqual([[1, "push"]]);
  });

  it("refuse un programme absent, un programme du code, un exercice inconnu : rien ne change", async () => {
    const avant = await programmes.programmeDuCompte(moi, "perso-haut");
    await expect(edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, id: "perso-absent" })).rejects.toMatchObject(refus("not_found"));
    await expect(edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, id: "full-body-3" })).rejects.toMatchObject(refus("validation_error"));
    const inconnu = [{ jourId: "a", nom: "A", creneaux: [creneau("carnet-fantome")] }];
    await expect(edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, jours: inconnu })).rejects.toMatchObject({ message: "Exercice inconnu : carnet-fantome" });
    await expect(edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, jours: [] })).rejects.toMatchObject(refus("validation_error"));
    expect(await programmes.programmeDuCompte(moi, "perso-haut")).toEqual(avant);
  });

  it("ne touche jamais le programme d'un autre compte", async () => {
    const duCode = [{ jourId: "a", nom: "A", creneaux: [creneau("squat")] }];
    await expect(edition.mettreAJourProgrammePerso(autre, { ...PROGRAMME, jours: duCode, nom: "Piraté" })).rejects.toMatchObject(refus("not_found"));
    expect((await programmes.programmeDuCompte(moi, "perso-haut"))?.nom).toBe("Haut et jambes");
  });
});

describe("programme actif", () => {
  it("accepte un programme du code ou un programme personnel, refuse un inconnu ou celui d'un autre compte", async () => {
    await edition.choisirProgrammeActif(moi, "perso-haut");
    expect(await lecture.getProgrammeActif(moi)).toBe("perso-haut");
    await edition.choisirProgrammeActif(moi, "full-body-3");
    expect(await lecture.getProgrammeActif(moi)).toBe("full-body-3");
    await expect(edition.choisirProgrammeActif(moi, "perso-inconnu")).rejects.toMatchObject(refus("validation_error"));
    await expect(edition.choisirProgrammeActif(autre, "perso-haut")).rejects.toMatchObject(refus("validation_error"));
    expect(await lecture.getProgrammeActif(autre)).toBeNull();
  });
});

describe("supprimerExercicePerso", () => {
  it("refuse un exercice cité par un programme, avec son nom ; un autre exercice est supprimé", async () => {
    await edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, jours: [{ jourId: "push", nom: "Push", creneaux: [creneau("perso-gainage")] }] });
    await expect(edition.supprimerExercicePerso(moi, { id: "perso-gainage" })).rejects.toMatchObject({
      code: "conflict",
      message: "Exercice utilisé par le programme « Haut du corps »",
    });
    expect(exercice("perso-gainage", await programmes.catalogueDuCompte(moi))).toBeDefined();
    await programmes.ecrireExercicesPerso(moi, [TRACTION]);
    await edition.supprimerExercicePerso(moi, { id: "perso-traction" });
    expect(exercice("perso-traction", await programmes.catalogueDuCompte(moi))).toBeUndefined();
  });

  it("refuse aussi un exercice cité seulement comme variante", async () => {
    await programmes.ecrireExercicesPerso(moi, [TRACTION]);
    const variante = { ...creneau("tractions"), variante: { exerciceId: "perso-traction" } };
    await programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-variante", jours: [{ jourId: "a", nom: "A", creneaux: [variante] }] });
    await expect(edition.supprimerExercicePerso(moi, { id: "perso-traction" })).rejects.toMatchObject(refus("conflict"));
    await edition.supprimerProgrammePerso(moi, { id: "perso-variante" });
    await edition.supprimerExercicePerso(moi, { id: "perso-traction" });
  });

  it("refuse un absent, un identifiant du code, et ne touche pas l'exercice d'un autre compte", async () => {
    await expect(edition.supprimerExercicePerso(moi, { id: "perso-absent" })).rejects.toMatchObject(refus("not_found"));
    await expect(edition.supprimerExercicePerso(moi, { id: "squat" })).rejects.toMatchObject(refus("validation_error"));
    await expect(edition.supprimerExercicePerso(autre, { id: "perso-gainage" })).rejects.toMatchObject(refus("not_found"));
    expect(exercice("perso-gainage", await programmes.catalogueDuCompte(moi))).toBeDefined();
  });
});

describe("mettreAJourExercicePerso et ecrireExercicePerso", () => {
  it("remplace la fiche d'un exercice existant ; un absent est refusé", async () => {
    await edition.mettreAJourExercicePerso(moi, { ...GAINAGE, nom: "Gainage planche lestée", materiel: "barre" });
    expect(exercice("perso-gainage", await programmes.catalogueDuCompte(moi))).toMatchObject({ nom: "Gainage planche lestée", materiel: "barre", unite: "s" });
    await expect(edition.mettreAJourExercicePerso(moi, { ...GAINAGE, id: "perso-absent" })).rejects.toMatchObject(refus("not_found"));
    await expect(edition.mettreAJourExercicePerso(moi, { ...GAINAGE, primaires: ["cou"] })).rejects.toMatchObject(refus("validation_error"));
    await expect(edition.mettreAJourExercicePerso(autre, GAINAGE)).rejects.toMatchObject(refus("not_found"));
  });

  it("ecrireExercicePerso crée, puis rejoué remplace : même identifiant, même état final", async () => {
    expect(await edition.ecrireExercicePerso(moi, TRACTION)).toBe(true);
    expect(await edition.ecrireExercicePerso(moi, { ...TRACTION, nom: "Traction large" })).toBe(false);
    expect(await edition.ecrireExercicePerso(moi, { ...TRACTION, nom: "Traction large" })).toBe(false);
    const catalogue = await programmes.catalogueDuCompte(moi);
    expect(exercice("perso-traction", catalogue)?.nom).toBe("Traction large");
    expect((await programmes.catalogueDuCompte(autre)).has("perso-traction")).toBe(false);
    await edition.supprimerExercicePerso(moi, { id: "perso-traction" });
  });

  it("creerExercicePerso et creerProgrammePerso refusent un identifiant déjà pris", async () => {
    await expect(edition.creerExercicePerso(moi, GAINAGE)).rejects.toMatchObject(refus("conflict"));
    await expect(edition.creerProgrammePerso(moi, PROGRAMME)).rejects.toMatchObject(refus("conflict"));
    await edition.creerProgrammePerso(moi, { ...PROGRAMME, id: "perso-neuf" });
    expect(await programmes.programmeDuCompte(moi, "perso-neuf")).not.toBeNull();
    await edition.supprimerProgrammePerso(moi, { id: "perso-neuf" });
  });
});

describe("supprimerProgrammePerso", () => {
  it("refuse le programme actif sans rien changer, puis le supprime une fois un autre choisi, planning compris", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "perso-haut", jourSemaine: 5, jourId: "push" });
    await edition.choisirProgrammeActif(moi, "perso-haut");
    await expect(edition.supprimerProgrammePerso(moi, { id: "perso-haut" })).rejects.toMatchObject({
      code: "conflict",
      message: expect.stringContaining("programme actif"),
    });
    expect(await programmes.programmeDuCompte(moi, "perso-haut")).not.toBeNull();
    expect(await lecture.getProgrammeActif(moi)).toBe("perso-haut");
    expect((await planningDe("perso-haut")).length).toBeGreaterThan(0);
    await edition.choisirProgrammeActif(moi, "full-body-3");
    await edition.supprimerProgrammePerso(moi, { id: "perso-haut" });
    expect(await programmes.programmeDuCompte(moi, "perso-haut")).toBeNull();
    expect(await planningDe("perso-haut")).toEqual([]);
  });

  it("refuse un absent, un programme du code, et ne supprime pas celui d'un autre compte", async () => {
    await expect(edition.supprimerProgrammePerso(moi, { id: "perso-haut" })).rejects.toMatchObject(refus("not_found"));
    await expect(edition.supprimerProgrammePerso(moi, { id: "full-body-3" })).rejects.toMatchObject(refus("validation_error"));
    await programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-garde" });
    await expect(edition.supprimerProgrammePerso(autre, { id: "perso-garde" })).rejects.toMatchObject(refus("not_found"));
    expect(await programmes.programmeDuCompte(moi, "perso-garde")).not.toBeNull();
    await edition.supprimerProgrammePerso(moi, { id: "perso-garde" });
  });
});

describe("séances passées intactes", () => {
  it("la séance et ses séries survivent à la suppression de leur programme et de leur exercice", async () => {
    await programmes.ecrireProgrammePerso(moi, { ...PROGRAMME, id: "perso-histoire", jours: [{ jourId: "push", nom: "Push", creneaux: [creneau("perso-gainage")] }] });
    const entete = { id: SEANCE, programmeId: "perso-histoire", jourId: "push", debutA: "2026-10-20T17:00:00.000Z" };
    await ecriture.enregistrerSerie(moi, { seance: entete, serie: SERIE(1, "perso-gainage") }, MAINTENANT);
    await ecriture.enregistrerSerie(moi, { seance: entete, serie: SERIE(2, "perso-gainage") }, MAINTENANT);
    const sansGainage = [{ jourId: "legs", nom: "Jambes", creneaux: [creneau("squat")] }];
    await edition.mettreAJourProgrammePerso(moi, { ...PROGRAMME, id: "perso-histoire", jours: sansGainage });
    await edition.supprimerProgrammePerso(moi, { id: "perso-histoire" });
    await edition.supprimerExercicePerso(moi, { id: "perso-gainage" });
    expect((await seanceRepository.findSeance(SEANCE, testDb.db as DB))?.programmeId).toBe("perso-histoire");
    expect(await seanceRepository.seriesDeSeance(SEANCE, moi, testDb.db as DB)).toHaveLength(2);
    const detail = await lecture.getDetailSeance(moi, SEANCE);
    expect(detail?.bilan.nbSeries).toBe(2);
    expect((await lecture.getHistorique(moi)).find((h) => h.id === SEANCE)?.nbSeries).toBe(2);
  });
});
