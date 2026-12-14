import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { decalerJour } from "@/lib/nutrition";
import { SCENARIO_TYPE, simuler } from "../helpers/simulateur";

// Le bilan du dimanche face à une cible réglée à la main : il la lit, il ne la réécrit jamais.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const bilans = await import("@/lib/server/services/bilan.service");
const profils = await import("@/lib/server/services/profil.service");

const MAINTENANT = new Date("2026-10-21T10:15:00.000Z");
const DIMANCHE = "2026-10-18";
const VIE = simuler({ ...SCENARIO_TYPE, graine: 4242, debut: decalerJour(DIMANCHE, -56) });
const id = (n: number) => `eeeeeeee-eeee-4eee-8eee-${String(n).padStart(12, "0")}`;
const REGLAGE = { kcalManuelle: 2600, proteinesManuellesG: 150, bonusSeanceKcal: 200 };

let moi: string;

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "bilan-cible@example.com", passwordHash: "x" })).id;
  await profilRepository.upsert({ accountId: moi, sexe: "homme", naissance: "2005-03-14", tailleCm: 178, poidsKg: 75, masseGrassePct: null, activite: "moderee", objectif: "masse", rythmePctSemaine: null });
  for (const p of VIE.pesees) await journalRepository.enregistrerPesee(moi, p.jour, p.kg);
  await journalRepository.ajouterLignes(
    [...VIE.apports].map(([jour, kcal], i) => ({ id: id(i), accountId: moi, jour, repas: "midi" as const, source: "perso" as const, ref: "journee", nom: "Journée", quantiteG: 100, kcal, proteines: 0, glucides: 0, lipides: 0 })),
  );
});

afterAll(async () => {
  await testDb.close();
});

describe("bilan et cible réglée à la main", () => {
  it("compare les apports à la base en vigueur : la cible réglée à la main, pas la calculée", async () => {
    const avant = await bilans.getBilan(moi, MAINTENANT);
    const calculee = avant?.calcul.cibles.kcal ?? 0;
    expect(avant?.cibleReglee).toBeNull();
    expect(avant?.calcul.explication.join(" ")).not.toContain("Ta cible reste");
    await profils.reglerCibleManuelle(moi, { ...REGLAGE, kcalManuelle: calculee });
    const apres = await bilans.getBilan(moi, MAINTENANT);
    expect(apres?.calcul.explication.join(" ")).toContain(`Ta cible reste à`);
  });

  it("montre la cible calculée, non appliquée, tant que le réglage à la main existe", async () => {
    await profils.revenirAuCalcul(moi);
    const calculee = (await bilans.getBilan(moi, MAINTENANT))?.cibles.kcal;
    await profils.reglerCibleManuelle(moi, REGLAGE);
    const v = await bilans.getBilan(moi, MAINTENANT);
    expect(v?.cibles).toMatchObject({ source: "manuelle", kcal: REGLAGE.kcalManuelle });
    expect(v?.cibleReglee).toMatchObject({ kcalManuelle: REGLAGE.kcalManuelle, cibleCalculeeKcal: calculee });
    expect(v?.cibleReglee?.cibleCalculeeKcal).not.toBe(REGLAGE.kcalManuelle);
  });

  it("un bilan validé ne touche pas kcal_manuelle", async () => {
    const calcul = (await bilans.getBilan(moi, MAINTENANT))?.calcul;
    expect(await bilans.validerBilan(moi, { jour: DIMANCHE, fatigue: false, semaineAllegee: false }, MAINTENANT)).toBe(true);
    expect(await profils.getProfil(moi)).toMatchObject(REGLAGE);
    const v = await bilans.getBilan(moi, MAINTENANT);
    expect(v?.applique?.kcal).toBe(calcul?.cibles.kcal);
    expect(v?.cibles).toMatchObject({ source: "manuelle", kcal: REGLAGE.kcalManuelle });
    expect(v?.cibleReglee?.cibleCalculeeKcal).toBe(v?.applique?.kcal);
    expect(v?.applique?.kcal).not.toBe(REGLAGE.kcalManuelle);
  });

  it("ne revient au calcul que sur l'action explicite, qui applique alors la cible du bilan", async () => {
    await profils.revenirAuCalcul(moi);
    expect(await profils.getProfil(moi)).toMatchObject({ kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null });
    const v = await bilans.getBilan(moi, MAINTENANT);
    expect(v?.cibleReglee).toBeNull();
    expect(v?.cibles).toMatchObject({ source: "calculee", kcal: v?.applique?.kcal });
  });
});
