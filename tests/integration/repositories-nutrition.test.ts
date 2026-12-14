import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accountRepository } from "@/lib/server/repositories/account.repo";
import { journalRepository } from "@/lib/server/repositories/journal.repo";
import { profilRepository } from "@/lib/server/repositories/profil.repo";
import { makeTestDb, type TestDb } from "../helpers/test-db";

let ctx: TestDb;
let moi: string;
let autre: string;

const id = (n: number) => `ffffffff-ffff-4fff-8fff-${String(n).padStart(12, "0")}`;
const JOUR = "2026-11-10";
const libre = (accountId: string, n: number) => ({ id: id(n), accountId, jour: JOUR, repas: "midi" as const, nom: "Plat du resto", kcal: 800, proteines: 40, glucides: null, lipides: null });

const PROFIL = {
  sexe: "homme" as const,
  naissance: "2005-03-12",
  tailleCm: 178,
  poidsKg: 75,
  masseGrassePct: null,
  activite: "moderee" as const,
  objectif: "masse" as const,
  rythmePctSemaine: null,
};

beforeAll(async () => {
  ctx = await makeTestDb();
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" }, ctx.db)).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" }, ctx.db)).id;
});

afterAll(async () => {
  await ctx.close();
});

describe("journalRepository : repas libre", () => {
  it("ajoute une ligne libre de 100 g, sans glucides ni lipides, comptée par kcalParJour", async () => {
    await journalRepository.ajouterRepasLibre(libre(moi, 1), ctx.db);
    const [ligne] = await journalRepository.lignesDuJour(moi, JOUR, ctx.db);
    expect(ligne).toMatchObject({ source: "libre", ref: "libre", quantiteG: 100, kcal: 800, proteines: 40, glucides: null, lipides: null });
    expect(await journalRepository.kcalParJour(moi, JOUR, JOUR, ctx.db)).toEqual([{ jour: JOUR, kcal: 800 }]);
  });

  it("rejoue sans doublon et sans réécrire la ligne existante", async () => {
    await journalRepository.ajouterRepasLibre({ ...libre(moi, 1), nom: "Autre", kcal: 1 }, ctx.db);
    const lignes = await journalRepository.lignesDuJour(moi, JOUR, ctx.db);
    expect(lignes).toHaveLength(1);
    expect(lignes[0]?.nom).toBe("Plat du resto");
  });

  it("garde la date de création fournie (import)", async () => {
    const createdAt = new Date("2026-11-10T11:30:00.000Z");
    await journalRepository.ajouterRepasLibre({ ...libre(moi, 2), createdAt }, ctx.db);
    expect((await journalRepository.findLigne(id(2), ctx.db))?.createdAt).toEqual(createdAt);
  });

  it("lignesDuJour garde un ordre stable quand des lignes partagent la même date de création", async () => {
    const createdAt = new Date("2026-11-11T08:00:00.000Z");
    const lot = [30, 20, 10].map((n) => ({ ...libre(moi, n), jour: "2026-11-11", createdAt }));
    await Promise.all(lot.map((ligne) => journalRepository.ajouterRepasLibre(ligne, ctx.db)));
    const lignes = await journalRepository.lignesDuJour(moi, "2026-11-11", ctx.db);
    expect(lignes.map((l) => l.id)).toEqual([id(10), id(20), id(30)]);
  });

  it("modifierLibre change nom, kcal, protéines et créneau, jamais la quantité", async () => {
    const row = await journalRepository.modifierLibre(id(1), moi, { nom: "Burger", kcal: 950, proteines: 35, glucides: null, lipides: null, repas: "soir" }, ctx.db);
    expect(row).toMatchObject({ nom: "Burger", kcal: 950, proteines: 35, repas: "soir", quantiteG: 100, glucides: null });
  });

  it("modifierLibre refuse une ligne d'une autre source, d'un autre compte ou absente", async () => {
    await journalRepository.ajouterLignes(
      [{ id: id(3), accountId: moi, jour: JOUR, repas: "midi", source: "perso", ref: "x", nom: "Riz", quantiteG: 150, kcal: 130, proteines: 3, glucides: 28, lipides: 0.3 }],
      ctx.db,
    );
    const champs = { nom: "Piraté", kcal: 1, proteines: 1, glucides: null, lipides: null, repas: "matin" as const };
    expect(await journalRepository.modifierLibre(id(3), moi, champs, ctx.db)).toBeNull();
    expect(await journalRepository.modifierLibre(id(1), autre, champs, ctx.db)).toBeNull();
    expect(await journalRepository.modifierLibre(id(99), moi, champs, ctx.db)).toBeNull();
    expect((await journalRepository.findLigne(id(3), ctx.db))?.nom).toBe("Riz");
    expect((await journalRepository.findLigne(id(1), ctx.db))?.nom).toBe("Burger");
  });

  it("le CHECK de la base refuse une ligne libre qui n'est pas à 100 g", async () => {
    await expect(
      journalRepository.ajouterLignes(
        [{ id: id(4), accountId: moi, jour: JOUR, repas: "midi", source: "libre", ref: "libre", nom: "x", quantiteG: 50, kcal: 1, proteines: 1, glucides: null, lipides: null }],
        ctx.db,
      ),
    ).rejects.toThrow();
  });
});

describe("profilRepository : cible à la main et tour de bras", () => {
  it("les colonnes sont nulles à la création (cible calculée)", async () => {
    await profilRepository.upsert({ accountId: moi, ...PROFIL }, ctx.db);
    expect(await profilRepository.findByAccount(moi, ctx.db)).toMatchObject({ kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null, tourBrasCm: null });
  });

  it("reglerCible pose les trois valeurs sans toucher au reste, puis revient au calcul avec null", async () => {
    expect(await profilRepository.reglerCible(moi, { kcalManuelle: 2800, proteinesManuellesG: 150, bonusSeanceKcal: 200 }, ctx.db)).toBe(true);
    expect(await profilRepository.findByAccount(moi, ctx.db)).toMatchObject({ kcalManuelle: 2800, proteinesManuellesG: 150, bonusSeanceKcal: 200, poidsKg: 75 });
    await profilRepository.reglerCible(moi, { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null }, ctx.db);
    expect(await profilRepository.findByAccount(moi, ctx.db)).toMatchObject({ kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null });
  });

  it("un upsert du profil ne réécrit pas le réglage à la main", async () => {
    await profilRepository.reglerCible(moi, { kcalManuelle: 2600, proteinesManuellesG: null, bonusSeanceKcal: 150 }, ctx.db);
    await profilRepository.upsert({ accountId: moi, ...PROFIL, poidsKg: 76 }, ctx.db);
    expect(await profilRepository.findByAccount(moi, ctx.db)).toMatchObject({ kcalManuelle: 2600, bonusSeanceKcal: 150, poidsKg: 76 });
  });

  it("reglerTourBras pose puis efface la mesure, sans toucher la cible", async () => {
    expect(await profilRepository.reglerTourBras(moi, 38.5, ctx.db)).toBe(true);
    expect(await profilRepository.findByAccount(moi, ctx.db)).toMatchObject({ tourBrasCm: 38.5, kcalManuelle: 2600 });
    await profilRepository.reglerTourBras(moi, null, ctx.db);
    expect((await profilRepository.findByAccount(moi, ctx.db))?.tourBrasCm).toBeNull();
  });

  it("rend faux, sans rien créer, quand le compte n'a pas de profil", async () => {
    expect(await profilRepository.reglerCible(autre, { kcalManuelle: 2000, proteinesManuellesG: null, bonusSeanceKcal: null }, ctx.db)).toBe(false);
    expect(await profilRepository.reglerTourBras(autre, 30, ctx.db)).toBe(false);
    expect(await profilRepository.findByAccount(autre, ctx.db)).toBeNull();
  });
});
