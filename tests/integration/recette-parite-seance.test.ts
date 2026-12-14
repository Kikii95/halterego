import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Recette de parité, parcours 2 : la séance, du choix du programme à la restauration après suppression.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const lecture = await import("@/lib/server/services/seance.service");
const edition = await import("@/lib/server/services/programmes-edition.service");

// Mercredi 09/12/2026.
const MAINTENANT = new Date("2026-12-09T20:00:00.000Z");
const seanceId = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`;
const serieId = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, "0")}`;
const debut = (jour: number) => `2026-12-0${jour}T17:00:00.000Z`;
const faiteA = (jour: number, minutes: number) => new Date(Date.parse(debut(jour)) + minutes * 60_000).toISOString();

const CHAUFFE = { id: "perso-chauffe", nom: "Échauffement", primaires: [], materiel: "autre", polyarticulaire: false, aCocher: true };
const GAINAGE = { id: "perso-gainage-lest", nom: "Gainage lesté", primaires: ["abdominaux"], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" };
const creneau = (exerciceId: string, extra: Record<string, unknown> = {}) => ({ exerciceId, series: 3, repsMin: 6, repsMax: 10, ...extra });
const PROGRAMME = {
  id: "perso-recette",
  nom: "Recette haut du corps",
  description: "Fictif",
  seancesParSemaine: 2,
  jours: [
    {
      jourId: "haut",
      nom: "Haut",
      creneaux: [
        creneau("perso-chauffe"),
        creneau("developpe-couche", { superset: "A", variante: { exerciceId: "developpe-couche-halteres" } }),
        creneau("tractions", { superset: "B" }),
        creneau("perso-gainage-lest", { repsMin: 30, repsMax: 60 }),
      ],
    },
  ],
};

let moi: string;
let autre: string;

const entete = (n: number, jour: number) => ({ id: seanceId(n), programmeId: "perso-recette", jourId: "haut", debutA: debut(jour) });
async function noter(n: number, jour: number, exerciceId: string, numero: number, chargeKg: number, reps: number) {
  const seance = entete(n, jour);
  const serie = { id: serieId(n * 100 + numero + exerciceId.length), exerciceId, position: 0, numero, chargeKg, reps, faiteA: faiteA(jour, numero) };
  await ecriture.enregistrerSerie(moi, { seance, serie }, MAINTENANT);
}

beforeAll(async () => {
  moi = (await accountRepository.create({ email: "recette-seance@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "recette-seance-autre@example.com", passwordHash: "x" })).id;
});
afterAll(async () => {
  await testDb.close();
});

describe("recette 2 : séance", () => {
  it("programme prédéfini choisi, puis programme personnel créé par l'éditeur et choisi", async () => {
    await ecriture.choisirProgramme(moi, { programmeId: "full-body-3" });
    expect(await lecture.getProgrammeActif(moi)).toBe("full-body-3");
    await edition.creerExercicePerso(moi, CHAUFFE);
    await edition.creerExercicePerso(moi, GAINAGE);
    await edition.creerProgrammePerso(moi, PROGRAMME);
    await ecriture.choisirProgramme(moi, { programmeId: "perso-recette" });
    expect(await lecture.getProgrammeActif(moi)).toBe("perso-recette");
    await expect(ecriture.choisirProgramme(autre, { programmeId: "perso-recette" })).rejects.toMatchObject({ code: "validation_error" });
  });

  it("la séance du jour montre superset (repos après B seulement), variante, case à cocher et exercice en secondes", async () => {
    const etat = await lecture.getEtatSeance(moi, MAINTENANT);
    if (!etat.programme) throw new Error("programme attendu");
    const [chauffe, a, b, gainage] = etat.exercices;
    expect(chauffe).toMatchObject({ exerciceId: "perso-chauffe", aCocher: true, series: 1 });
    expect(a).toMatchObject({ superset: "A", reposS: 0, variante: { exerciceId: "developpe-couche-halteres" } });
    expect(b).toMatchObject({ superset: "B" });
    expect(b?.reposS).toBeGreaterThan(0);
    expect(gainage).toMatchObject({ unite: "s", aCocher: false });
  });

  it("une séance se joue : échauffement coché, séries, variante, notes, fin", async () => {
    await noter(1, 8, "perso-chauffe", 1, 0, 1);
    await noter(1, 8, "developpe-couche-halteres", 1, 30, 8);
    await noter(1, 8, "tractions", 1, 0, 8);
    await noter(1, 8, "perso-gainage-lest", 1, 0, 45);
    await ecriture.ecrireNotes(moi, { seanceId: seanceId(1), notes: "Poste pris, haltères à la place" });
    await ecriture.terminerSeance(moi, { seanceId: seanceId(1), finA: faiteA(8, 50) }, MAINTENANT);
    const detail = await lecture.getDetailSeance(moi, seanceId(1));
    expect(detail).toMatchObject({ notes: "Poste pris, haltères à la place", nom: "Recette haut du corps · Haut" });
    expect(JSON.stringify(detail?.bilan)).toContain("perso-gainage-lest");
    const reprise = await lecture.getEtatSeance(moi, MAINTENANT);
    expect(reprise.programme && reprise.enCours).toBeNull();
    expect(await lecture.getDetailSeance(autre, seanceId(1))).toBeNull();
  });

  it("rejouer une série ne l'ajoute pas ; une note vide efface les notes", async () => {
    await noter(1, 8, "tractions", 1, 0, 8);
    const [recente] = (await lecture.getHistoriquePage(moi, { limite: 1 })).seances;
    expect(recente).toMatchObject({ id: seanceId(1), nbSeries: 4 });
    await ecriture.ecrireNotes(moi, { seanceId: seanceId(1), notes: "  " });
    expect((await lecture.getDetailSeance(moi, seanceId(1)))?.notes ?? null).toBeNull();
    await ecriture.ecrireNotes(moi, { seanceId: seanceId(1), notes: "Poste pris, haltères à la place" });
    await expect(ecriture.ecrireNotes(autre, { seanceId: seanceId(1), notes: "piraté" })).rejects.toBeDefined();
  });

  it("l'historique se pagine sans trou ni doublon, la plus récente d'abord", async () => {
    await noter(2, 6, "tractions", 1, 0, 9);
    await noter(3, 4, "tractions", 1, 0, 10);
    const premiere = await lecture.getHistoriquePage(moi, { limite: 2 });
    expect(premiere.seances.map((s) => s.id)).toEqual([seanceId(1), seanceId(2)]);
    expect(premiere.curseurSuivant).toBeDefined();
    const seconde = await lecture.getHistoriquePage(moi, { limite: 2, curseur: premiere.curseurSuivant });
    expect(seconde.seances.map((s) => s.id)).toEqual([seanceId(3)]);
    expect(seconde.curseurSuivant).toBeUndefined();
    expect(premiere.seances[0]).toMatchObject({ supersets: 1, notes: "Poste pris, haltères à la place" });
    expect((await lecture.getHistoriquePage(autre, {})).seances).toEqual([]);
  });

  it("supprimer puis restaurer rend la séance et ses séries, le rejeu ne double rien", async () => {
    const avant = await lecture.getDetailSeance(moi, seanceId(1));
    const paquet = await ecriture.supprimerSeance(moi, { seanceId: seanceId(1) });
    expect(await lecture.getDetailSeance(moi, seanceId(1))).toBeNull();
    expect((await lecture.getHistoriquePage(moi, { limite: 10 })).seances).toHaveLength(2);
    expect(await ecriture.restaurerSeance(moi, paquet, MAINTENANT)).toBe(true);
    expect(await ecriture.restaurerSeance(moi, paquet, MAINTENANT)).toBe(false);
    expect(await lecture.getDetailSeance(moi, seanceId(1))).toEqual(avant);
    expect((await lecture.getHistoriquePage(moi, { limite: 10 })).seances).toHaveLength(3);
    await expect(ecriture.restaurerSeance(autre, paquet, MAINTENANT)).rejects.toMatchObject({ code: "forbidden" });
    await expect(ecriture.supprimerSeance(autre, { seanceId: seanceId(1) })).rejects.toMatchObject({ code: "not_found" });
  });
});
