import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";

// Séance du jour d'après le planning, jour passé, notes, suppression annulable, catalogue du compte :
// les services tels que les routes les appellent, sur un Postgres en mémoire.
const testDb = vi.hoisted(() => ({ db: null as DB | null, close: async () => {} }));
vi.mock("@/db/client", async () => {
  const { makeTestDb } = await import("../helpers/test-db");
  const ctx = await makeTestDb();
  testDb.db = ctx.db;
  testDb.close = ctx.close;
  return { db: ctx.db };
});

const { SAISIE_SEANCE } = await import("@/core/constants");
const { accountRepository } = await import("@/lib/server/repositories/account.repo");
const { seanceRepository } = await import("@/lib/server/repositories/seance.repo");
const ecriture = await import("@/lib/server/services/seance-ecriture.service");
const lecture = await import("@/lib/server/services/seance.service");
const planning = await import("@/lib/server/services/planning.service");
const programmes = await import("@/lib/server/services/programmes.service");
const { plateauxDuProgramme } = await import("@/lib/server/services/entrainement-suivi.service");

// Mercredi 21/10/2026 : jour de semaine 3 ; la semaine commence le lundi 19.
const MAINTENANT = new Date("2026-10-21T10:00:00.000Z");
const seanceId = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`;
const serieId = (n: number) => `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, "0")}`;
const entete = (n: number, jourId: string, debutA: string, programmeId = "full-body-3") => ({ id: seanceId(n), programmeId, jourId, debutA });
const serie = (n: number, e: ReturnType<typeof entete>, exerciceId = "squat", reps = 8, chargeKg = 100) => ({
  seance: e,
  serie: { id: serieId(Number(e.id.slice(-12)) * 100 + n), exerciceId, position: 0, numero: n, chargeKg, reps, faiteA: new Date(Date.parse(e.debutA) + n * 60_000).toISOString() },
});
const etat = async (choix = {}) => {
  const e = await lecture.getEtatSeance(moi, MAINTENANT, choix);
  if (!e.programme) throw new Error("programme attendu");
  return e;
};
let moi: string;
let autre: string;
beforeAll(async () => {
  moi = (await accountRepository.create({ email: "moi@example.com", passwordHash: "x" })).id;
  autre = (await accountRepository.create({ email: "autre@example.com", passwordHash: "x" })).id;
  await ecriture.choisirProgramme(moi, { programmeId: "full-body-3" });
});

afterAll(async () => {
  await testDb.close();
});

describe("planning et séance du jour", () => {
  it("sans planning : la rotation du programme", async () => {
    expect(await etat()).toMatchObject({ origine: "rotation", date: "2026-10-21", jour: { id: "a" } });
  });

  it("avec un planning : la journée prévue ce jour-là, pas celle de la rotation", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3, jourId: "c" });
    expect(await etat()).toMatchObject({ origine: "planning", jour: { id: "c" } });
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3, jourId: "b" });
    expect((await etat()).jour.id).toBe("b");
  });

  it("retirer le jour ramène à la rotation ; retirer deux fois ne casse rien", async () => {
    expect(await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3 })).toBe(true);
    expect(await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3 })).toBe(false);
    expect((await etat()).origine).toBe("rotation");
  });

  it("refuse un programme inconnu, une journée inconnue, un jour de semaine hors 1 à 7", async () => {
    const refus = { code: "validation_error" };
    await expect(planning.definirJourPlanning(moi, { programmeId: "perso-nul", jourSemaine: 1, jourId: "a" })).rejects.toMatchObject(refus);
    await expect(planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 1, jourId: "z" })).rejects.toMatchObject(refus);
    await expect(planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 8, jourId: "a" })).rejects.toMatchObject(refus);
    await expect(planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 0, jourId: "a" })).rejects.toMatchObject(refus);
  });

  it("le planning est propre à son compte et à son programme", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 5, jourId: "c" });
    expect([...(await planning.planningDuProgramme(moi, "full-body-3"))]).toEqual([[5, "c"]]);
    expect((await planning.planningDuProgramme(autre, "full-body-3")).size).toBe(0);
    expect((await planning.planningDuProgramme(moi, "haut-bas-4")).size).toBe(0);
    await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 5 });
  });

  it("la bande de la semaine : prévue, manquée, faite, repos, avec le jour d'aujourd'hui", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 1, jourId: "a" });
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 2, jourId: "b" });
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 5, jourId: "c" });
    const faite = entete(10, "b", "2026-10-20T17:00:00.000Z");
    await ecriture.enregistrerSerie(moi, serie(1, faite), MAINTENANT);
    await ecriture.terminerSeance(moi, { seanceId: faite.id, finA: "2026-10-20T18:00:00.000Z" }, MAINTENANT);
    const bande = await planning.bandeDeLaSemaine(moi, MAINTENANT);
    expect(bande.map((j) => j.etat)).toEqual(["manquee", "faite", "repos", "repos", "prevue", "repos", "repos"]);
    expect(bande.find((j) => j.estAujourdHui)?.jour).toBe("2026-10-21");
    expect(bande[0]?.jour).toBe("2026-10-19");
    expect((await planning.bandeDeLaSemaine(autre, MAINTENANT)).every((j) => j.etat === "repos")).toBe(true);
    for (const jourSemaine of [1, 2, 5]) await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine });
    await ecriture.supprimerSeance(moi, { seanceId: faite.id });
  });
});

describe("autre journée et jour passé", () => {
  it("choisir une autre journée que celle du planning, sans changer le programme actif", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3, jourId: "b" });
    expect(await etat({ jourId: "c" })).toMatchObject({ origine: "choisie", jour: { id: "c" } });
    expect(await lecture.getProgrammeActif(moi)).toBe("full-body-3");
    await expect(lecture.getEtatSeance(moi, MAINTENANT, { jourId: "z" })).rejects.toMatchObject({ code: "validation_error" });
    await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 3 });
  });

  it("préparer un jour passé : la journée planifiée ce jour-là", async () => {
    await planning.definirJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 1, jourId: "c" });
    expect(await etat({ date: "2026-10-19" })).toMatchObject({ origine: "planning", date: "2026-10-19", jour: { id: "c" }, enCours: null });
    expect(await etat({ date: "2026-10-20" })).toMatchObject({ origine: "rotation", date: "2026-10-20" });
    await planning.retirerJourPlanning(moi, { programmeId: "full-body-3", jourSemaine: 1 });
  });

  it("refuse un jour futur ou plus ancien que la borne de saisie", async () => {
    const trop = new Date(MAINTENANT.getTime() - (SAISIE_SEANCE.RETARD_MAX_JOURS + 2) * 86_400_000).toISOString().slice(0, 10);
    await expect(lecture.getEtatSeance(moi, MAINTENANT, { date: "2026-10-23" })).rejects.toMatchObject({ code: "validation_error" });
    await expect(lecture.getEtatSeance(moi, MAINTENANT, { date: trop })).rejects.toMatchObject({ code: "validation_error" });
    await expect(lecture.getEtatSeance(moi, MAINTENANT, { date: "pas-une-date" })).rejects.toMatchObject({ code: "validation_error" });
  });

  it("enregistre une séance d'un jour passé, relue à sa date ; une date trop ancienne est refusée", async () => {
    const passee = entete(20, "c", "2026-10-15T17:00:00.000Z");
    await ecriture.enregistrerSerie(moi, serie(1, passee), MAINTENANT);
    await ecriture.terminerSeance(moi, { seanceId: passee.id, finA: "2026-10-15T18:00:00.000Z" }, MAINTENANT);
    const detail = await lecture.getDetailSeance(moi, passee.id);
    expect(detail).toMatchObject({ debutA: "2026-10-15T17:00:00.000Z", nom: "Full body · Séance C" });
    expect(detail?.bilan.nbSeries).toBe(1);
    const ancienne = entete(21, "c", "2026-09-01T17:00:00.000Z");
    await expect(ecriture.enregistrerSerie(moi, serie(1, ancienne), MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    expect((await lecture.getHistorique(moi)).find((h) => h.id === passee.id)?.nom).toBe("Full body · Séance C");
  });
});

describe("notes", () => {
  const ouverte = entete(30, "a", "2026-10-21T08:00:00.000Z");

  it("écrites, relues, remplacées (dernière écriture gagne) puis effacées", async () => {
    await ecriture.enregistrerSerie(moi, serie(1, ouverte), MAINTENANT);
    await ecriture.ecrireNotes(moi, { seanceId: ouverte.id, notes: "  Genou raide  " });
    expect((await lecture.getDetailSeance(moi, ouverte.id))?.notes).toBe("Genou raide");
    await ecriture.ecrireNotes(moi, { seanceId: ouverte.id, notes: "Mieux" });
    await ecriture.ecrireNotes(moi, { seanceId: ouverte.id, notes: "Mieux" });
    expect((await lecture.getDetailSeance(moi, ouverte.id))?.notes).toBe("Mieux");
    await ecriture.ecrireNotes(moi, { seanceId: ouverte.id, notes: "   " });
    expect((await lecture.getDetailSeance(moi, ouverte.id))?.notes).toBeNull();
  });

  it("refuse la séance d'un autre compte (not_found), une séance inconnue, des notes trop longues", async () => {
    await expect(ecriture.ecrireNotes(autre, { seanceId: ouverte.id, notes: "intrus" })).rejects.toMatchObject({ code: "not_found" });
    await expect(ecriture.ecrireNotes(moi, { seanceId: seanceId(99), notes: "x" })).rejects.toMatchObject({ code: "not_found" });
    const longues = "x".repeat(SAISIE_SEANCE.NOTES_MAX_CARACTERES + 1);
    await expect(ecriture.ecrireNotes(moi, { seanceId: ouverte.id, notes: longues })).rejects.toMatchObject({ code: "validation_error" });
    expect((await lecture.getDetailSeance(moi, ouverte.id))?.notes).toBeNull();
  });
});

describe("suppression et restauration", () => {
  const e = entete(40, "a", "2026-10-21T08:30:00.000Z");

  async function etatBrut() {
    const brut = await seanceRepository.toutPourExport(moi);
    return { seance: brut.seances.find((s) => s.id === e.id), series: brut.series.filter((s) => s.seanceId === e.id) };
  }

  it("supprime la séance et rend de quoi la rétablir à l'identique, séries comprises", async () => {
    for (const n of [1, 2, 3]) await ecriture.enregistrerSerie(moi, serie(n, e, "squat", 8 + n), MAINTENANT);
    await ecriture.terminerSeance(moi, { seanceId: e.id, finA: "2026-10-21T09:15:00.000Z" }, MAINTENANT);
    await ecriture.ecrireNotes(moi, { seanceId: e.id, notes: "Bonne séance" });
    const avant = await etatBrut();
    expect(avant.series).toHaveLength(3);

    const paquet = await ecriture.supprimerSeance(moi, { seanceId: e.id });
    expect(paquet.series.map((s) => s.id)).toEqual([4001, 4002, 4003].map(serieId));
    expect(await lecture.getDetailSeance(moi, e.id)).toBeNull();
    expect(await etatBrut()).toEqual({ seance: undefined, series: [] });

    expect(await ecriture.restaurerSeance(moi, JSON.parse(JSON.stringify(paquet)), MAINTENANT)).toBe(true);
    expect(await etatBrut()).toEqual(avant);
  });

  it("restaurer deux fois ne crée aucun doublon", async () => {
    const paquet = await ecriture.supprimerSeance(moi, { seanceId: e.id });
    expect(await ecriture.restaurerSeance(moi, paquet, MAINTENANT)).toBe(true);
    expect(await ecriture.restaurerSeance(moi, paquet, MAINTENANT)).toBe(false);
    expect((await etatBrut()).series).toHaveLength(3);
  });

  it("supprimer une séance déjà supprimée ou d'un autre compte : not_found, rien n'est touché", async () => {
    await expect(ecriture.supprimerSeance(autre, { seanceId: e.id })).rejects.toMatchObject({ code: "not_found" });
    await expect(ecriture.supprimerSeance(moi, { seanceId: seanceId(98) })).rejects.toMatchObject({ code: "not_found" });
    expect((await etatBrut()).series).toHaveLength(3);
  });

  it("un autre compte ne peut ni restaurer ni écraser la séance de quelqu'un d'autre", async () => {
    const paquet = await ecriture.supprimerSeance(moi, { seanceId: e.id });
    await ecriture.restaurerSeance(moi, paquet, MAINTENANT);
    await expect(ecriture.restaurerSeance(autre, paquet, MAINTENANT)).rejects.toMatchObject({ code: "forbidden" });
    expect((await seanceRepository.toutPourExport(autre)).seances).toEqual([]);
  });

  it("refuse un paquet incohérent : série d'une autre séance, exercice inconnu, date du futur", async () => {
    const paquet = await ecriture.supprimerSeance(moi, { seanceId: e.id });
    const refus = { code: "validation_error" };
    const [premiere] = paquet.series;
    if (!premiere) throw new Error("série attendue");
    const etrangere = { ...paquet, series: [{ ...premiere, seanceId: seanceId(77) }] };
    await expect(ecriture.restaurerSeance(moi, etrangere, MAINTENANT)).rejects.toMatchObject(refus);
    const inconnue = { ...paquet, series: [{ ...premiere, exerciceId: "perso-fantome" }] };
    await expect(ecriture.restaurerSeance(moi, inconnue, MAINTENANT)).rejects.toMatchObject(refus);
    const futur = { ...paquet, seance: { ...paquet.seance, debutA: "2026-12-31T10:00:00.000Z" } };
    await expect(ecriture.restaurerSeance(moi, futur, MAINTENANT)).rejects.toMatchObject(refus);
    expect((await seanceRepository.toutPourExport(moi)).seances.some((s) => s.id === e.id)).toBe(false);
    await ecriture.restaurerSeance(moi, paquet, MAINTENANT);
  });
});

describe("catalogue du compte", () => {
  const AUTRE_ENTETE = entete(50, "push", "2026-10-21T07:00:00.000Z", "perso-haut");

  beforeAll(async () => {
    await programmes.ecrireExercicesPerso(moi, [
      { id: "perso-gainage-lest", nom: "Gainage lesté", primaires: ["abdominaux"], materiel: "poids-du-corps", polyarticulaire: false, unite: "s" },
      { id: "carnet-echauf", nom: "Échauffement", primaires: ["epaules"], materiel: "autre", polyarticulaire: false, aCocher: true },
      { id: "perso-curl-banc", nom: "Curl au banc", primaires: ["biceps"], materiel: "halteres", polyarticulaire: false },
    ]);
    const creneau = (exerciceId: string, repsMin: number, repsMax: number) => ({ exerciceId, series: 3, repsMin, repsMax });
    await programmes.ecrireProgrammePerso(moi, {
      id: "perso-haut",
      nom: "Haut du corps",
      seancesParSemaine: 1,
      jours: [{ jourId: "push", nom: "Push", creneaux: [creneau("carnet-echauf", 1, 1), creneau("perso-curl-banc", 8, 12), creneau("perso-gainage-lest", 30, 60)] }],
    });
  });

  it("un exercice personnel est accepté, l'inconnu refusé, et chez un autre compte il est inconnu", async () => {
    await ecriture.enregistrerSerie(moi, serie(1, AUTRE_ENTETE, "perso-curl-banc", 10, 14), MAINTENANT);
    const inconnu = serie(2, AUTRE_ENTETE, "perso-fantome");
    await expect(ecriture.enregistrerSerie(moi, inconnu, MAINTENANT)).rejects.toMatchObject({ code: "validation_error", message: "Exercice inconnu" });
    const chezAutre = entete(51, "a", "2026-10-21T07:00:00.000Z");
    await expect(ecriture.enregistrerSerie(autre, serie(3, chezAutre, "perso-curl-banc"), MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    expect((await seanceRepository.toutPourExport(autre)).series).toEqual([]);
  });

  it("refuse un programme ou une journée inconnus du compte, accepte un programme personnel", async () => {
    await expect(ecriture.choisirProgramme(autre, { programmeId: "perso-haut" })).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.enregistrerSerie(autre, serie(4, entete(52, "a", "2026-10-21T07:00:00.000Z", "perso-haut")), MAINTENANT)).rejects.toMatchObject({ code: "validation_error" });
    await expect(ecriture.enregistrerSerie(moi, serie(5, entete(53, "inconnue", "2026-10-21T07:00:00.000Z", "perso-haut")), MAINTENANT)).rejects.toMatchObject({ message: "Journée inconnue" });
    await ecriture.choisirProgramme(moi, { programmeId: "perso-haut" });
    expect(await lecture.getProgrammeActif(moi)).toBe("perso-haut");
  });

  it("la séance du jour d'un programme personnel est planifiée avec le catalogue du compte", async () => {
    const e = await etat();
    expect(e.jour.id).toBe("push");
    const [echauffement, curl, gainage] = e.exercices;
    expect(echauffement).toMatchObject({ nom: "Échauffement", aCocher: true, series: 1 });
    expect(curl).toMatchObject({ nom: "Curl au banc", materiel: "halteres", unite: "reps" });
    expect(curl?.proposition).toMatchObject({ motif: "progresse", chargeKg: 14 });
    expect(gainage).toMatchObject({ unite: "s", recordE1rm: null });
  });

  it("l'historique et le détail nomment programme et exercices personnels", async () => {
    const histo = await lecture.getHistorique(moi);
    expect(histo.find((h) => h.id === AUTRE_ENTETE.id)?.nom).toBe("Haut du corps · Push");
    const detail = await lecture.getDetailSeance(moi, AUTRE_ENTETE.id);
    expect(detail?.bilan.lignes[0]?.nom).toBe("Curl au banc");
  });

  it("une case cochée et un exercice en secondes ne comptent ni record ni plateau", async () => {
    const e = AUTRE_ENTETE;
    const ancienne = entete(55, "push", "2026-10-19T07:00:00.000Z", "perso-haut");
    await ecriture.enregistrerSerie(moi, serie(1, ancienne, "perso-curl-banc", 8, 10), MAINTENANT);
    await ecriture.enregistrerSerie(moi, serie(2, ancienne, "perso-gainage-lest", 10, 5), MAINTENANT);
    const extra = (n: number, exerciceId: string, position: number, reps: number, chargeKg: number) => ({
      seance: e,
      serie: { id: serieId(Number(e.id.slice(-12)) * 100 + n), exerciceId, position, numero: 1, chargeKg, reps, faiteA: `2026-10-21T07:1${n}:00.000Z` },
    });
    await ecriture.enregistrerSerie(moi, extra(6, "carnet-echauf", 1, 0, 0), MAINTENANT);
    await ecriture.enregistrerSerie(moi, extra(7, "perso-gainage-lest", 2, 10, 20), MAINTENANT);
    const detail = await lecture.getDetailSeance(moi, e.id);
    const parNom = new Map(detail?.bilan.lignes.map((l) => [l.nom, l]));
    expect(parNom.get("Échauffement")?.record).toBe(false);
    expect(parNom.get("Gainage lesté")?.record).toBe(false);
    expect(parNom.get("Curl au banc")?.record).toBe(true);
    expect(detail?.bilan.records).toBe(1);
    expect((await plateauxDuProgramme(moi)).map((p) => p.exerciceId)).not.toContain("carnet-echauf");
  });

  it("une séance ouverte sur l'exercice d'un compte reprend son historique pour proposer la charge", async () => {
    const termine = { seanceId: AUTRE_ENTETE.id, finA: "2026-10-21T08:00:00.000Z" };
    await ecriture.terminerSeance(moi, termine, MAINTENANT);
    const e = await etat();
    const curl = e.exercices.find((x) => x.exerciceId === "perso-curl-banc");
    expect(curl?.proposition.chargeKg).toBe(14);
  });
});
