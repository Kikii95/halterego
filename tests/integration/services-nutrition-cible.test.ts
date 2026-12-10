import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Cible du jour réglée à la main, bonus des jours de séance, retour au calcul : services sur PGlite.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const { planningRepository } = await import("@/lib/server/repositories/planning.repo");
const { getJournee } = await import("@/lib/server/services/journal.service");
const { estJourDeSeance } = await import("@/lib/server/services/cibles.service");
const profils = await import("@/lib/server/services/profil.service");

// Mercredi 21/10/2026 à Paris.
const MAINTENANT = new Date("2026-10-21T10:15:00.000Z");
const AUJOURDHUI = "2026-10-21";
const HIER = "2026-10-20";
const TZ = "Europe/Paris";
const MERCREDI = 3;
const JEUDI = 4;
const REGLAGE = { kcalManuelle: 2800, proteinesManuellesG: 160, bonusSeanceKcal: 300 };
const sansReglage = { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null };

let moi: string;

const cibles = async (jour: string) => (await getJournee(moi, jour, MAINTENANT)).cibles;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "cible@example.com", passwordHash: "x" })).id;
  await profilRepository.upsert({
    accountId: moi,
    sexe: "homme",
    naissance: "2005-03-14",
    tailleCm: 178,
    poidsKg: 75,
    masseGrassePct: null,
    activite: "moderee",
    objectif: "masse",
    rythmePctSemaine: null,
  });
});

afterAll(async () => {
  await testDb.close();
});

describe("cible du jour réglée à la main", () => {
  it("est calculée par défaut, puis réglée à la main, puis revient au calcul", async () => {
    const calculee = await cibles(AUJOURDHUI);
    expect(calculee).toMatchObject({ source: "calculee", bonusKcal: 0 });
    await profils.reglerCibleManuelle(moi, REGLAGE);
    const reglee = await cibles(AUJOURDHUI);
    expect(reglee).toMatchObject({ source: "manuelle", kcal: REGLAGE.kcalManuelle, proteinesG: REGLAGE.proteinesManuellesG, bonusKcal: 0 });
    expect(reglee?.cibleCalculeeKcal).toBe(calculee?.kcal);
    await profils.revenirAuCalcul(moi);
    expect(await cibles(AUJOURDHUI)).toMatchObject({ source: "calculee", kcal: calculee?.kcal });
    expect(await profils.getProfil(moi)).toMatchObject(sansReglage);
  });

  it("n'ajoute le bonus que les jours de séance : séance notée, ou jour à venir planifié", async () => {
    await profils.reglerCibleManuelle(moi, REGLAGE);
    expect(await cibles(AUJOURDHUI)).toMatchObject({ kcal: 2800, bonusKcal: 0 });
    await seanceRepository.ouvrirSeance({ id: "11111111-1111-4111-8111-111111111111", accountId: moi, programmeId: "full-body-3", jourId: "a", debutA: new Date("2026-10-21T07:00:00Z") });
    expect(await cibles(AUJOURDHUI)).toMatchObject({ kcal: 3100, bonusKcal: 300 });
    expect(await cibles(HIER)).toMatchObject({ kcal: 2800, bonusKcal: 0 });

    await seanceRepository.choisirProgramme(moi, "full-body-3");
    await planningRepository.definirJour({ accountId: moi, programmeId: "full-body-3", jourSemaine: JEUDI, jourId: "b" });
    await planningRepository.definirJour({ accountId: moi, programmeId: "full-body-3", jourSemaine: MERCREDI - 1, jourId: "c" });
    expect(await estJourDeSeance(moi, "2026-10-22", TZ, AUJOURDHUI)).toBe(true);
    expect(await estJourDeSeance(moi, "2026-10-23", TZ, AUJOURDHUI)).toBe(false);
    expect(await estJourDeSeance(moi, HIER, TZ, AUJOURDHUI)).toBe(false);
  });

  it("ignore le bonus en mode calculé : la dépense mesurée compte déjà les séances", async () => {
    await profilRepository.reglerCible(moi, { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: 300 });
    expect(await cibles(AUJOURDHUI)).toMatchObject({ source: "calculee", bonusKcal: 0 });
  });

  it("refuse une valeur hors bornes, un entier fractionné et un bonus sans cible", async () => {
    await profils.reglerCibleManuelle(moi, REGLAGE);
    const mauvaises = [
      { ...REGLAGE, kcalManuelle: 500 },
      { ...REGLAGE, kcalManuelle: 9000 },
      { ...REGLAGE, kcalManuelle: 2800.5 },
      { ...REGLAGE, proteinesManuellesG: 10 },
      { ...REGLAGE, bonusSeanceKcal: 5000 },
      { ...sansReglage, bonusSeanceKcal: 300 },
      { kcalManuelle: 2800 },
    ];
    for (const saisie of mauvaises) {
      await expect(profils.reglerCibleManuelle(moi, saisie)).rejects.toMatchObject({ code: "validation_error" });
    }
    expect(await profils.getProfil(moi)).toMatchObject(REGLAGE);
  });

  it("garde le réglage quand le profil est réenregistré, et règle le tour de bras", async () => {
    await profils.enregistrerProfil(moi, { sexe: "homme", naissance: "2005-03-14", tailleCm: 179, poidsKg: 76, masseGrassePct: null, activite: "moderee", objectif: "masse", rythmePctSemaine: null });
    expect(await profils.getProfil(moi)).toMatchObject({ ...REGLAGE, tailleCm: 179 });
    await profils.reglerTourBras(moi, { tourBrasCm: 38.5 });
    expect(await profils.getProfil(moi)).toMatchObject({ tourBrasCm: 38.5 });
    await expect(profils.reglerTourBras(moi, { tourBrasCm: 400 })).rejects.toMatchObject({ code: "validation_error" });
    await profils.reglerTourBras(moi, { tourBrasCm: null });
    expect((await profils.getProfil(moi))?.tourBrasCm).toBeNull();
  });

  it("refuse le réglage d'un compte sans profil", async () => {
    const sans = (await accountRepository.create({ email: "sansprofil@example.com", passwordHash: "x" })).id;
    await expect(profils.reglerCibleManuelle(sans, REGLAGE)).rejects.toMatchObject({ code: "not_found" });
    await expect(profils.revenirAuCalcul(sans)).rejects.toMatchObject({ code: "not_found" });
  });
});
