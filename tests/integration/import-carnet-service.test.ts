import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Import du carnet sur un vrai Postgres en mémoire : aperçu sans écriture, import en transaction, rejeu, isolation.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { ISSUE_REGLAGE, IMPORT_CARNET } = await import("@/core/constants");
const { isAppError } = await import("@/core/errors");
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const { propositionRepository } = await import("@/lib/server/repositories/proposition.repo");
const { apercuImport, importer, traiterImport } = await import("@/lib/server/services/import-carnet.service");
const { creerCompte, decompter } = await import("../helpers/compte-import");
const { jeuNormal, jeuVolume } = await import("../unit/import-carnet-fabrique");

const SANS_CIBLE = { reprendreCible: false };
// Jeu « volume » : import et rejeu chacun sous cinq secondes (mesuré : moins d'une seconde sur PGlite).
const DUREE_MAX_MS = 5_000;
const BD = () => testDb.db as DB;
const VIDE = {
  exercicesPerso: 0,
  programmes: 0,
  planning: 0,
  seances: 0,
  series: 0,
  repas: 0,
  stock: 0,
  pesees: 0,
  seancesAProposer: 0,
};

let compteur = 0;
const nouveauCompte = (options?: Parameters<typeof creerCompte>[2]) => creerCompte(BD(), `import${compteur++}@example.com`, options);

afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await testDb.close();
});

async function refus(promesse: Promise<unknown>) {
  const erreur = await promesse.then(
    () => null,
    (e: unknown) => e,
  );
  expect(isAppError(erreur)).toBe(true);
  return erreur as { code: string; message: string };
}

describe("aperçu", () => {
  let moi: string;
  beforeAll(async () => {
    moi = await nouveauCompte();
  });

  it("chiffre ce qui sera écrit sans rien écrire", async () => {
    const apercu = await apercuImport(moi, jeuNormal());
    expect(apercu.essai).toBe(true);
    expect(apercu.rapport.comptes).toMatchObject({ journees: 3, seances: 7, repas: 80, stock: 12, pesees: 21, seancesAProposer: 5, planning: 3 });
    expect(apercu.rapport.comptes.series).toBeGreaterThan(50);
    expect(apercu.rapport.exercices.gardesAPart.length).toBeGreaterThan(0);
    expect(apercu.reglages.cibleCarnet).toEqual({ kcal: 2700, proteinesG: 130, bonusKcal: 200 });
    expect(apercu.prerequis).toEqual({ profil: true, consentement: true });
    expect(await decompter(BD(), moi)).toEqual(VIDE);
    expect((await profilRepository.findByAccount(moi, BD()))?.tourBrasCm).toBeNull();
  });

  it("dit ce qui manque avant d'importer pour de bon", async () => {
    const nu = await nouveauCompte({ consentement: false, profil: false });
    expect((await apercuImport(nu, jeuNormal())).prerequis).toEqual({ profil: false, consentement: false });
  });
});

describe("import du jeu normal", () => {
  it("écrit les comptes annoncés par l'aperçu, ni plus ni moins", async () => {
    const moi = await nouveauCompte();
    const apercu = await apercuImport(moi, jeuNormal());
    const resultat = await importer(moi, jeuNormal(), SANS_CIBLE);
    const { comptes } = apercu.rapport;
    expect(resultat.essai).toBe(false);
    expect(resultat.crees).toEqual(comptes);
    expect(Object.values(resultat.existants).every((n) => n === 0)).toBe(true);
    expect(await decompter(BD(), moi)).toEqual({
      exercicesPerso: comptes.exercicesPerso,
      programmes: 1,
      planning: comptes.planning,
      seances: comptes.seances,
      series: comptes.series,
      repas: comptes.repas,
      stock: comptes.stock,
      pesees: comptes.pesees,
      seancesAProposer: comptes.seancesAProposer,
    });
  });

  it("second passage du même export : zéro ligne ajoutée, comptes identiques", async () => {
    const moi = await nouveauCompte();
    const premier = await importer(moi, jeuNormal(), SANS_CIBLE);
    const apres = await decompter(BD(), moi);
    const second = await importer(moi, jeuNormal(), SANS_CIBLE);
    expect(Object.values(second.crees).every((n) => n === 0)).toBe(true);
    expect(second.existants).toEqual(premier.crees);
    expect(await decompter(BD(), moi)).toEqual(apres);
  });

  it("deux comptes importent le même export sans se voir", async () => {
    const [a, b, vide] = [await nouveauCompte(), await nouveauCompte(), await nouveauCompte()];
    await importer(a, jeuNormal(), SANS_CIBLE);
    await importer(b, jeuNormal(), SANS_CIBLE);
    expect(await decompter(BD(), b)).toEqual(await decompter(BD(), a));
    expect(await decompter(BD(), vide)).toEqual(VIDE);
  });

  it("garde ce qui est déjà là : une pesée du même jour n'est pas réécrite", async () => {
    const moi = await nouveauCompte();
    const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
    const jour = (jeuNormal().weights as { date: string }[])[0]?.date as string;
    await journalRepository.enregistrerPesee(moi, jour, 99.9, BD());
    const resultat = await importer(moi, jeuNormal(), SANS_CIBLE);
    expect(resultat.existants.pesees).toBe(1);
    expect((await journalRepository.peseeDuJour(moi, jour, BD()))?.poidsKg).toBe(99.9);
  });
});

describe("exercices sans muscle", () => {
  it("acceptés pour une case à cocher (échauffement, cardio), refusés sinon", async () => {
    const { ecrireExercicesPerso } = await import("@/lib/server/services/programmes.service");
    const moi = await nouveauCompte();
    const exercice = { id: "carnet-sans-muscle", nom: "Sans muscle", primaires: [], materiel: "autre", polyarticulaire: false };
    expect((await refus(ecrireExercicesPerso(moi, [exercice], BD()))).message).toBe("Au moins un muscle principal");
    expect(await ecrireExercicesPerso(moi, [{ ...exercice, aCocher: true }], BD())).toEqual({ crees: 1, existants: 0 });
  });
});

describe("tout ou rien", () => {
  it("une erreur au milieu de l'écriture n'en laisse aucune trace, puis l'import repart proprement", async () => {
    const moi = await nouveauCompte();
    vi.spyOn(propositionRepository, "ajouterPropositions").mockRejectedValueOnce(new Error("panne simulée"));
    await expect(importer(moi, jeuNormal(), SANS_CIBLE)).rejects.toThrow("panne simulée");
    expect(await decompter(BD(), moi)).toEqual(VIDE);
    const resultat = await importer(moi, jeuNormal(), SANS_CIBLE);
    expect(resultat.crees.seances).toBe(7);
    expect((await decompter(BD(), moi)).seances).toBe(7);
  });
});

describe("refus typés, rien d'écrit", () => {
  it("sans consentement aux données de santé", async () => {
    const moi = await nouveauCompte({ consentement: false });
    expect((await refus(importer(moi, jeuNormal(), SANS_CIBLE))).code).toBe("forbidden");
    expect(await decompter(BD(), moi)).toEqual(VIDE);
  });

  it("sans profil", async () => {
    const moi = await nouveauCompte({ profil: false });
    expect((await refus(importer(moi, jeuNormal(), SANS_CIBLE))).code).toBe("conflict");
    expect(await decompter(BD(), moi)).toEqual(VIDE);
  });

  it("export qui n'est pas un objet, ou trop volumineux", async () => {
    const moi = await nouveauCompte();
    expect((await refus(importer(moi, [1, 2], SANS_CIBLE))).code).toBe("validation_error");
    const gros = { ...jeuNormal(), remplissage: "x".repeat(IMPORT_CARNET.TAILLE_MAX_OCTETS) };
    expect((await refus(importer(moi, gros, SANS_CIBLE))).message).toContain("trop volumineux");
    expect(await decompter(BD(), moi)).toEqual(VIDE);
  });

  it("enveloppe de la route invalide", async () => {
    const moi = await nouveauCompte();
    for (const saisie of [null, {}, { export: "texte" }, { export: {}, reprendreCible: "oui" }, { export: {}, autre: 1 }]) {
      expect((await refus(traiterImport(moi, saisie, true))).code).toBe("validation_error");
    }
  });
});

describe("réglages du carnet", () => {
  it("cible reprise seulement sur demande, tour de bras seulement s'il est vide", async () => {
    const sans = await nouveauCompte();
    const r1 = await importer(sans, jeuNormal(), SANS_CIBLE);
    expect(r1.reglages).toEqual({ tourBras: ISSUE_REGLAGE.APPLIQUE, cible: ISSUE_REGLAGE.NON_DEMANDE });
    const p1 = await profilRepository.findByAccount(sans, BD());
    expect(p1).toMatchObject({ tourBrasCm: 31, kcalManuelle: null, bonusSeanceKcal: null });

    const avec = await nouveauCompte();
    await profilRepository.reglerTourBras(avec, 40, BD());
    const r2 = await importer(avec, jeuNormal(), { reprendreCible: true });
    expect(r2.reglages).toEqual({ tourBras: ISSUE_REGLAGE.DEJA_RENSEIGNE, cible: ISSUE_REGLAGE.APPLIQUE });
    expect(await profilRepository.findByAccount(avec, BD())).toMatchObject({
      tourBrasCm: 40,
      kcalManuelle: 2700,
      proteinesManuellesG: 130,
      bonusSeanceKcal: 200,
    });
  });
});

describe("jeu volume", () => {
  it("importé en une transaction, durée mesurée, rejeu sans ligne de plus", async () => {
    const moi = await nouveauCompte();
    const export_ = jeuVolume();
    const debut = performance.now();
    const premier = await importer(moi, export_, SANS_CIBLE);
    const duree = performance.now() - debut;
    const apres = await decompter(BD(), moi);
    console.info(`[import-carnet] jeu volume : import en ${duree.toFixed(0)} ms, ${premier.crees.series} séries, ${premier.crees.repas} repas, ${premier.crees.seances} séances`);
    expect(premier.crees).toMatchObject({ seances: 300, repas: 1824, stock: 300, pesees: 450, seancesAProposer: 102 });
    expect(apres.series).toBe(premier.crees.series);
    expect(duree).toBeLessThan(DUREE_MAX_MS);
    const debutRejeu = performance.now();
    const second = await importer(moi, export_, SANS_CIBLE);
    const dureeRejeu = performance.now() - debutRejeu;
    console.info(`[import-carnet] jeu volume : rejeu en ${dureeRejeu.toFixed(0)} ms`);
    expect(dureeRejeu).toBeLessThan(DUREE_MAX_MS);
    expect(Object.values(second.crees).every((n) => n === 0)).toBe(true);
    expect(await decompter(BD(), moi)).toEqual(apres);
  });
});
