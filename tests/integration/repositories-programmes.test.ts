import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { NewExercicePerso, NewProgrammePerso } from "@/db/schema";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { planningRepository } from "@/lib/server/repositories/planning.repo";
import { programmePersoRepository } from "@/lib/server/repositories/programme-perso.repo";
import { makeTestDb, type TestDb } from "../helpers/test-db";

let ctx: TestDb;
let moi: string;
let autre: string;

const exercice = (accountId: string, id: string, nom: string): NewExercicePerso => ({
  accountId,
  id,
  nom,
  primaires: ["dos"],
  secondaires: [],
  materiel: "machine",
  polyarticulaire: false,
});
const programme = (accountId: string, id: string, nom: string): NewProgrammePerso => ({
  accountId,
  id,
  nom,
  description: "fictif",
  seancesParSemaine: 3,
  jours: [{ jourId: "a", nom: "A", creneaux: [] }],
});

beforeAll(async () => {
  ctx = await makeTestDb();
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" }, ctx.db)).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" }, ctx.db)).id;
});

afterAll(async () => {
  await ctx.close();
});

describe("programmePersoRepository : exercices", () => {
  it("ajoute puis retrouve un exercice, avec les valeurs par défaut du schéma", async () => {
    expect(await programmePersoRepository.ajouterExercice(exercice(moi, "carnet-lcurl", "Leg curl"), ctx.db)).toBe(true);
    const row = await programmePersoRepository.findExercice(moi, "carnet-lcurl", ctx.db);
    expect(row).toMatchObject({ nom: "Leg curl", unite: "reps", aCocher: false });
  });

  it("rejoue sans doublon et sans réécrire la ligne existante", async () => {
    const rejeu = await programmePersoRepository.ajouterExercice(exercice(moi, "carnet-lcurl", "Autre nom"), ctx.db);
    expect(rejeu).toBe(false);
    expect((await programmePersoRepository.findExercice(moi, "carnet-lcurl", ctx.db))?.nom).toBe("Leg curl");
    const liste = await programmePersoRepository.listerExercices(moi, ctx.db);
    expect(liste.filter((e) => e.id === "carnet-lcurl")).toHaveLength(1);
  });

  it("isole les comptes : même identifiant chez un autre, jamais visible chez moi", async () => {
    expect(await programmePersoRepository.ajouterExercice(exercice(autre, "carnet-lcurl", "Celui de l'autre"), ctx.db)).toBe(true);
    expect((await programmePersoRepository.findExercice(moi, "carnet-lcurl", ctx.db))?.nom).toBe("Leg curl");
    expect(await programmePersoRepository.findExercice(moi, "inconnu", ctx.db)).toBeNull();
    expect((await programmePersoRepository.listerExercices(autre, ctx.db)).map((e) => e.nom)).toEqual(["Celui de l'autre"]);
  });

  it("liste par nom croissant", async () => {
    await programmePersoRepository.ajouterExercice(exercice(moi, "perso-a", "Abducteurs"), ctx.db);
    const noms = (await programmePersoRepository.listerExercices(moi, ctx.db)).map((e) => e.nom);
    expect(noms).toEqual(["Abducteurs", "Leg curl"]);
  });
});

describe("programmePersoRepository : programmes", () => {
  it("ajoute un programme et relit son document jsonb tel quel", async () => {
    expect(await programmePersoRepository.ajouterProgramme(programme(moi, "carnet-programme", "Carnet"), ctx.db)).toBe(true);
    const row = await programmePersoRepository.findProgrammePerso(moi, "carnet-programme", ctx.db);
    expect(row?.jours).toEqual([{ jourId: "a", nom: "A", creneaux: [] }]);
  });

  it("rejoue sans doublon : la donnée déjà présente gagne", async () => {
    expect(await programmePersoRepository.ajouterProgramme(programme(moi, "carnet-programme", "Écrasé ?"), ctx.db)).toBe(false);
    const liste = await programmePersoRepository.listerProgrammes(moi, ctx.db);
    expect(liste).toHaveLength(1);
    expect(liste[0]?.nom).toBe("Carnet");
  });

  it("n'expose pas le programme d'un autre compte", async () => {
    expect(await programmePersoRepository.findProgrammePerso(autre, "carnet-programme", ctx.db)).toBeNull();
    expect(await programmePersoRepository.listerProgrammes(autre, ctx.db)).toEqual([]);
  });
});

describe("planningRepository", () => {
  const P = "carnet-programme";

  it("ajouterJours crée les lignes, rejoue sans doublon et rend le nombre créé", async () => {
    const lignes = [
      { accountId: moi, programmeId: P, jourSemaine: 1, jourId: "dospecs" },
      { accountId: moi, programmeId: P, jourSemaine: 3, jourId: "jambes" },
    ];
    expect(await planningRepository.ajouterJours(lignes, ctx.db)).toBe(2);
    expect(await planningRepository.ajouterJours([...lignes, { accountId: moi, programmeId: P, jourSemaine: 5, jourId: "bras" }], ctx.db)).toBe(1);
    expect(await planningRepository.ajouterJours([], ctx.db)).toBe(0);
    const jours = await planningRepository.planningDuProgramme(moi, P, ctx.db);
    expect(jours.map((j) => [j.jourSemaine, j.jourId])).toEqual([[1, "dospecs"], [3, "jambes"], [5, "bras"]]);
  });

  it("ajouterJours ne réécrit pas un jour déjà planifié", async () => {
    await planningRepository.ajouterJours([{ accountId: moi, programmeId: P, jourSemaine: 1, jourId: "autre" }], ctx.db);
    const [lundi] = await planningRepository.planningDuProgramme(moi, P, ctx.db);
    expect(lundi?.jourId).toBe("dospecs");
  });

  it("definirJour remplace le jour (dernière écriture gagne) et crée s'il manque", async () => {
    await planningRepository.definirJour({ accountId: moi, programmeId: P, jourSemaine: 1, jourId: "bras" }, ctx.db);
    await planningRepository.definirJour({ accountId: moi, programmeId: P, jourSemaine: 7, jourId: "jambes" }, ctx.db);
    const jours = await planningRepository.planningDuProgramme(moi, P, ctx.db);
    expect(jours.map((j) => [j.jourSemaine, j.jourId])).toEqual([[1, "bras"], [3, "jambes"], [5, "bras"], [7, "jambes"]]);
  });

  it("retirerJour rend vrai une fois, puis faux ; ne touche pas un autre programme ni un autre compte", async () => {
    await planningRepository.definirJour({ accountId: moi, programmeId: "full-body-3", jourSemaine: 5, jourId: "a" }, ctx.db);
    await planningRepository.definirJour({ accountId: autre, programmeId: P, jourSemaine: 5, jourId: "x" }, ctx.db);
    expect(await planningRepository.retirerJour(moi, P, 5, ctx.db)).toBe(true);
    expect(await planningRepository.retirerJour(moi, P, 5, ctx.db)).toBe(false);
    expect(await planningRepository.planningDuProgramme(moi, "full-body-3", ctx.db)).toHaveLength(1);
    expect(await planningRepository.planningDuProgramme(autre, P, ctx.db)).toHaveLength(1);
  });

  it("garde le planning par programme : revenir à un programme le retrouve", async () => {
    expect((await planningRepository.planningDuProgramme(moi, P, ctx.db)).length).toBe(3);
    expect(await planningRepository.planningDuProgramme(moi, "inconnu", ctx.db)).toEqual([]);
  });
});
