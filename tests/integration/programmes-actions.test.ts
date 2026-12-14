import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import type { ExercicePersoEntree } from "@/lib/validation/programme";

// Actions de l'éditeur de programme (L22) : compte résolu côté serveur, refus typés rendus en message, revalidation au succès.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {}, compte: "" }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});
vi.mock("@/lib/server/current-user", () => ({ requireAccountId: async () => testDb.compte }));
const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const programmes = await import("@/lib/server/services/programmes.service");
const actions = await import("@/app/(app)/seance/programme/actions");

const creneau = { exerciceId: "squat", series: 3, repsMin: 6, repsMax: 10 };
const PROGRAMME = { id: "perso-action", nom: "Programme d'action", description: "", seancesParSemaine: 1, jours: [{ jourId: "a", nom: "A", creneaux: [creneau] }] };
const EXERCICE: ExercicePersoEntree = { id: "perso-curl", nom: "Curl incliné", primaires: ["biceps"], materiel: "halteres", polyarticulaire: false };

beforeAll(async () => {
  testDb.compte = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
});

afterAll(async () => {
  await testDb.close();
});

beforeEach(() => {
  revalidatePath.mockClear();
});

describe("actions de l'éditeur de programme", () => {
  it("créer, mettre à jour puis supprimer un programme : { ok: true } et revalidation à chaque succès", async () => {
    expect(await actions.creerProgrammePersoAction(PROGRAMME)).toEqual({ ok: true });
    expect(await actions.mettreAJourProgrammePersoAction({ ...PROGRAMME, nom: "Renommé" })).toEqual({ ok: true });
    expect((await programmes.programmeDuCompte(testDb.compte, "perso-action"))?.nom).toBe("Renommé");
    expect(await actions.supprimerProgrammePersoAction("perso-action")).toEqual({ ok: true });
    expect(await programmes.programmeDuCompte(testDb.compte, "perso-action")).toBeNull();
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });

  it("un refus typé arrive en message lisible, sans revalidation : identifiant pris, programme actif", async () => {
    await actions.creerProgrammePersoAction(PROGRAMME);
    expect(await actions.creerProgrammePersoAction(PROGRAMME)).toEqual({ ok: false, error: "Un programme porte déjà cet identifiant" });
    expect(await actions.choisirProgrammeActifAction("perso-action")).toEqual({ ok: true });
    revalidatePath.mockClear();
    const refus = await actions.supprimerProgrammePersoAction("perso-action");
    expect(refus.ok).toBe(false);
    expect(refus.error).toContain("programme actif");
    expect(revalidatePath).not.toHaveBeenCalled();
    await actions.choisirProgrammeActifAction("full-body-3");
    expect(await actions.supprimerProgrammePersoAction("perso-action")).toEqual({ ok: true });
  });

  it("exercice : créer, mettre à jour, supprimer ; une saisie invalide ou un exercice cité est refusé", async () => {
    expect(await actions.creerExercicePersoAction(EXERCICE)).toEqual({ ok: true });
    expect(await actions.mettreAJourExercicePersoAction({ ...EXERCICE, nom: "Curl pupitre" })).toEqual({ ok: true });
    expect((await programmes.catalogueDuCompte(testDb.compte)).get("perso-curl")?.nom).toBe("Curl pupitre");
    expect((await actions.creerExercicePersoAction({ ...EXERCICE, id: "squat" })).ok).toBe(false);
    const citant = [{ jourId: "a", nom: "A", creneaux: [{ ...creneau, exerciceId: "perso-curl" }] }];
    await actions.creerProgrammePersoAction({ ...PROGRAMME, id: "perso-cite", jours: citant });
    expect((await actions.supprimerExercicePersoAction("perso-curl")).ok).toBe(false);
    await actions.supprimerProgrammePersoAction("perso-cite");
    expect(await actions.supprimerExercicePersoAction("perso-curl")).toEqual({ ok: true });
  });

  it("une saisie absente rend un message de validation, jamais une trace", async () => {
    const result = await actions.choisirProgrammeActifAction(undefined as unknown as string);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});
