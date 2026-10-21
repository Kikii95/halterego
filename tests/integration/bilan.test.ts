import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { decalerJour } from "@/lib/nutrition";
import { SCENARIO_TYPE, simuler } from "../helpers/simulateur";

// Bilan du dimanche sur un vrai Postgres en mémoire (PGlite) : 8 semaines de vie simulée, puis le bilan validé.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { erasureRepository } = await import("@/lib/server/repositories/erasure.repo");
const { journalRepository } = await import("@/lib/server/repositories/journal.repo");
const { profilRepository } = await import("@/lib/server/repositories/profil.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const { bilanRepository } = await import("@/lib/server/repositories/bilan.repo");
const bilans = await import("@/lib/server/services/bilan.service");
const { getJournee } = await import("@/lib/server/services/journal.service");
const { getEtatSeance } = await import("@/lib/server/services/seance.service");
const { buildExport } = await import("@/lib/server/services/export.service");

// Mercredi 21/10 à Paris : le bilan de la semaine est celui du dimanche 18.
const MAINTENANT = new Date("2026-10-21T10:15:00.000Z");
const DIMANCHE = "2026-10-18";
const VIE = simuler({ ...SCENARIO_TYPE, graine: 4242, debut: decalerJour(DIMANCHE, -56) });
const id = (n: number) => `dddddddd-dddd-4ddd-8ddd-${String(n).padStart(12, "0")}`;

let moi: string;

async function vivre(accountId: string) {
  for (const p of VIE.pesees) await journalRepository.enregistrerPesee(accountId, p.jour, p.kg);
  const lignes = [...VIE.apports].map(([jour, kcal], i) => ({
    id: id(i),
    accountId,
    jour,
    repas: "midi" as const,
    source: "perso" as const,
    ref: "journee",
    nom: "Journée",
    quantiteG: 100,
    kcal,
    proteines: 0,
    glucides: 0,
    lipides: 0,
  }));
  await journalRepository.ajouterLignes(lignes);
}

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "bilan@example.com", passwordHash: "x" })).id;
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
  await vivre(moi);
});

afterAll(async () => {
  await testDb.close();
});

describe("bilan du dimanche", () => {
  it("se calcule sur la semaine finie, la dépense mesurée près de la vraie", async () => {
    const v = await bilans.getBilan(moi, MAINTENANT);
    expect(v).not.toBeNull();
    if (!v) return;
    expect(v.dimanche).toBe(DIMANCHE);
    expect(v.applique).toBeNull();
    expect(v.calcul.mesure.mesuree).toBe(true);
    if (v.calcul.mesure.mesuree) expect(Math.abs(v.calcul.mesure.kcal - SCENARIO_TYPE.depenseVraie)).toBeLessThanOrEqual(60);
    // Première fois : la dépense ne s'écarte de celle de départ (2 732) que de 200 kcal au plus.
    expect(Math.abs(v.calcul.depenseRetenue - 2732)).toBeLessThanOrEqual(200);
    expect(v.courbe.length).toBeGreaterThan(40);
  });

  it("validé, il fixe la cible des jours suivants ; revalidé, rien ne change", async () => {
    const avant = await getJournee(moi, "2026-10-21", MAINTENANT);
    expect(await bilans.bilanEnAttente(moi, MAINTENANT)).toBe(DIMANCHE);
    expect(await bilans.validerBilan(moi, { jour: DIMANCHE, fatigue: false, semaineAllegee: false }, MAINTENANT)).toBe(true);
    expect(await bilans.validerBilan(moi, { jour: DIMANCHE, fatigue: true, semaineAllegee: true }, MAINTENANT)).toBe(false);
    expect(await bilans.bilanEnAttente(moi, MAINTENANT)).toBeNull();
    const v = await bilans.getBilan(moi, MAINTENANT);
    expect(v?.applique).toMatchObject({ jour: DIMANCHE, fatigue: false, semaineAllegee: false });
    const apres = await getJournee(moi, "2026-10-21", MAINTENANT);
    expect(apres.cibles?.kcal).toBe(v?.applique?.kcal);
    expect(apres.cibles?.depenseMesuree).toBe(true);
    expect(apres.cibles?.kcal).not.toBe(avant.cibles?.kcal);
    // Avant le dimanche du bilan, la cible reste celle de départ.
    expect((await getJournee(moi, "2026-10-17", MAINTENANT)).cibles?.depenseMesuree).toBe(false);
  });

  it("refuse un autre jour que le dimanche de la semaine, et une saisie invalide", async () => {
    await expect(bilans.validerBilan(moi, { jour: "2026-10-11", fatigue: false, semaineAllegee: false }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(bilans.validerBilan(moi, { jour: DIMANCHE }, MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
  });

  it("une semaine allégée validée divise les séries par deux pendant 7 jours", async () => {
    const autre = (await accountRepository.create({ email: "allege@example.com", passwordHash: "x" })).id;
    await profilRepository.upsert({ accountId: autre, sexe: "femme", naissance: "2000-01-01", tailleCm: 165, poidsKg: 60, masseGrassePct: null, activite: "legere", objectif: "maintien", rythmePctSemaine: null });
    await seanceRepository.choisirProgramme(autre, "full-body-3");
    const normal = await getEtatSeance(autre, MAINTENANT);
    await bilans.validerBilan(autre, { jour: DIMANCHE, fatigue: true, semaineAllegee: true }, MAINTENANT);
    const allege = await getEtatSeance(autre, MAINTENANT);
    if (!normal.programme || !allege.programme) throw new Error("programme attendu");
    expect(allege.semaineAllegee).toBe("2026-10-24");
    expect(allege.exercices.map((e) => e.series)).toEqual(normal.exercices.map((e) => Math.ceil(e.series / 2)));
    expect(await getEtatSeance(autre, new Date("2026-10-26T10:00:00Z"))).toMatchObject({ semaineAllegee: null });
  });

  it("le bilan est dans l'export et part avec l'effacement", async () => {
    const json = JSON.parse(await buildExport(moi, "json"));
    expect(json.bilans).toHaveLength(1);
    expect(json.bilans[0]).toMatchObject({ jour: DIMANCHE });
    expect(json.bilans[0].accountId).toBeUndefined();
    expect(await buildExport(moi, "csv")).toMatch(/^"bilan","2026-10-18","cible \d+ kcal/m);
    await erasureRepository.deleteAllData(moi);
    expect(await bilanRepository.derniersBilans(moi, 10)).toEqual([]);
  });
});
