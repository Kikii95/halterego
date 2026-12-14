import { CONNECTEUR, ENTRAINEMENT, SAISIE_SEANCE, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { SeanceRecord, SerieRecord } from "@/db/schema";
import {
  bilanSeance,
  decrireBilan,
  dureeEstimeeMin,
  dureeMin,
  jourDe,
  meilleureE1rm,
  numeroJourSemaine,
  planJour,
  prochainJour,
  uniteDe,
  type Bilan,
  type CatalogueExercices,
  type DescriptionLigne,
  type ExercicePlan,
  type HistoriqueExercice,
  type JourProgramme,
  type Programme,
} from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { historiqueEntreeSchema } from "@/lib/validation/connecteur";
import { choixJourSchema } from "@/lib/validation/seance";
import { decalerJour, jourCalendaire } from "@/lib/nutrition";
import { seanceRepository } from "../repositories/seance.repo";
import { decoderCurseur, encoderCurseur } from "./curseur";
import { seancesDeLExercice, semaineAllegeeJusquA } from "./entrainement-suivi.service";
import { fuseauDuCompte } from "./fuseau";
import { planningDuProgramme } from "./planning.service";
import { seanceDuJourPasse, type SeanceDuJourPasse } from "./seance-jour-passe.service";
import { catalogueDuCompte, lire, programmeDuCompte, programmesDuCompte } from "./programmes.service";

// Lecture des séances : la prochaine à faire (ou celle en cours), l'historique, le détail d'une séance.

export interface SeanceEnCours {
  id: string;
  debutA: string;
  notes: string | null;
  series: SerieCarnet[];
}

// D'où vient la journée proposée : séance reprise, choix explicite, planning du jour, rotation du programme.
export type OrigineJour = "en-cours" | "choisie" | "planning" | "rotation";

export type EtatSeance =
  | { programme: null }
  | {
      programme: Programme;
      jour: JourProgramme;
      origine: OrigineJour;
      // Jour calendaire (fuseau du compte) de la séance proposée : aujourd'hui, ou un jour passé choisi.
      date: string;
      exercices: ExercicePlan[];
      dureeMin: number;
      enCours: SeanceEnCours | null;
      // Dernier jour de la semaine allégée en cours (séries divisées par deux), ou null.
      semaineAllegee: string | null;
    };

export interface ChoixJour {
  jourId?: string | undefined;
  date?: string | undefined;
}

export function versCarnet(s: SerieRecord): SerieCarnet {
  const { id, exerciceId, position, numero, chargeKg, reps } = s;
  return { id, exerciceId, position, numero, chargeKg, reps, faiteA: s.faiteA.toISOString() };
}

// Les exercices d'une journée, variantes comprises : leur historique sert aussi à planifier la variante.
function exercicesDeLaJournee(jour: JourProgramme): string[] {
  const ids = jour.creneaux.flatMap((c) => (c.variante ? [c.exerciceId, c.variante.exerciceId] : [c.exerciceId]));
  return [...new Set(ids)];
}

// Par exercice : les séries de la dernière séance où il a été fait, et la meilleure e1RM de tout l'historique.
export async function historique(
  accountId: string,
  jour: JourProgramme,
  exclureSeanceId: string | null,
): Promise<Map<string, HistoriqueExercice>> {
  const ids = exercicesDeLaJournee(jour);
  const [recentes, pourRecords] = await Promise.all([
    seanceRepository.seriesPassees(accountId, ids, exclureSeanceId, ENTRAINEMENT.HISTORIQUE_SERIES_MAX),
    seanceRepository.seriesPourRecords(accountId, ids, { exclureSeanceId }),
  ]);
  const resultat = new Map<string, HistoriqueExercice>();
  for (const id of ids) {
    const derniereId = recentes.find((s) => s.exerciceId === id)?.seanceId;
    const derniere = recentes
      .filter((s) => s.exerciceId === id && s.seanceId === derniereId)
      .sort((a, b) => a.numero - b.numero);
    const record = meilleureE1rm(pourRecords.filter((s) => s.exerciceId === id));
    resultat.set(id, { derniereSeance: derniere, recordE1rm: record > 0 ? record : null, seances: seancesDeLExercice(recentes, id) });
  }
  return resultat;
}

function enCoursDe(s: SeanceRecord, series: SerieRecord[]): SeanceEnCours {
  return { id: s.id, debutA: s.debutA.toISOString(), notes: s.notes, series: series.map(versCarnet) };
}

// En cours = pas terminée et une série notée il y a moins de 6 h (sinon : oubliée, elle part à l'historique).
async function seanceEnCours(accountId: string, maintenant: Date) {
  const derniere = await seanceRepository.derniereSeance(accountId);
  if (!derniere || derniere.finA) return { derniere, enCours: null };
  const series = await seanceRepository.seriesDeSeance(derniere.id, accountId);
  const derniereA = series.reduce((max, s) => Math.max(max, s.faiteA.getTime()), derniere.debutA.getTime());
  const limite = ENTRAINEMENT.SEANCE_EN_COURS_MAX_H * TIME.MINUTES_PER_HOUR * TIME.MS_PER_MINUTE;
  if (maintenant.getTime() - derniereA > limite) return { derniere, enCours: null };
  return { derniere, enCours: enCoursDe(derniere, series) };
}

// Un jour passé se choisit dans la borne de saisie (la même que celle des écritures), jamais dans le futur.
function lireChoix(saisie: ChoixJour, aujourdHui: string): { jourId?: string; date: string } {
  const { jourId, date } = lire(choixJourSchema, saisie);
  const jour = date ?? aujourdHui;
  if (jour > aujourdHui || jour < decalerJour(aujourdHui, -SAISIE_SEANCE.RETARD_MAX_JOURS)) {
    throw new AppError("validation_error", "Jour hors de la plage acceptée");
  }
  return jourId ? { jourId, date: jour } : { date: jour };
}

interface ContexteJour {
  prog: Programme;
  date: string;
  aujourdHui: string;
  jourId: string | undefined;
  derniere: SeanceRecord | null;
  enCours: SeanceEnCours | null;
  passee: SeanceDuJourPasse | null;
  accountId: string;
}

// Choix explicite, sinon séance en cours, sinon journée planifiée ce jour-là, sinon rotation du programme.
async function journeeProposee(c: ContexteJour): Promise<{ jour: JourProgramme; origine: OrigineJour }> {
  if (c.jourId) {
    const jour = jourDe(c.prog, c.jourId);
    if (!jour) throw new AppError("validation_error", "Journée inconnue");
    return { jour, origine: "choisie" };
  }
  const reprise = c.passee ? jourDe(c.prog, c.passee.seance.jourId) : undefined;
  if (reprise) return { jour: reprise, origine: "en-cours" };
  const memeProgramme = c.derniere?.programmeId === c.prog.id;
  const enCours = c.enCours && c.date === c.aujourdHui && memeProgramme && c.derniere ? jourDe(c.prog, c.derniere.jourId) : undefined;
  if (enCours) return { jour: enCours, origine: "en-cours" };
  const planifie = (await planningDuProgramme(c.accountId, c.prog.id)).get(numeroJourSemaine(c.date));
  const jourPlanifie = planifie ? jourDe(c.prog, planifie) : undefined;
  if (jourPlanifie) return { jour: jourPlanifie, origine: "planning" };
  return { jour: prochainJour(c.prog, memeProgramme ? (c.derniere?.jourId ?? null) : null), origine: "rotation" };
}

// La séance à faire : la reprise d'une séance en cours, sinon la journée du planning (ou celle choisie), sinon la rotation.
// `choix.jourId` fait une autre journée que celle prévue ; `choix.date` prépare une séance pour un jour passé.
export async function getEtatSeance(accountId: string, maintenant = new Date(), choix: ChoixJour = {}): Promise<EtatSeance> {
  const actif = await seanceRepository.findProgramme(accountId);
  const prog = actif ? await programmeDuCompte(accountId, actif.programmeId) : null;
  if (!prog) return { programme: null };
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone, maintenant);
  const { jourId, date } = lireChoix(choix, aujourdHui);
  const { derniere, enCours } = await seanceEnCours(accountId, maintenant);
  const passee = date === aujourdHui ? null : await seanceDuJourPasse({ accountId, prog, date, jourId, timezone });
  const { jour, origine } = await journeeProposee({ prog, date, aujourdHui, jourId, derniere, enCours, passee, accountId });
  const repriseDuJour = enCours && derniere?.jourId === jour.id && derniere.programmeId === prog.id && date === aujourdHui ? enCours : null;
  const reprise = passee ? enCoursDe(passee.seance, passee.series) : repriseDuJour;
  const [passe, semaineAllegee, catalogue] = await Promise.all([
    historique(accountId, jour, reprise?.id ?? null),
    semaineAllegeeJusquA(accountId, aujourdHui),
    catalogueDuCompte(accountId),
  ]);
  const exercices = planJour(jour, passe, { catalogue, semaineAllegee: semaineAllegee != null });
  return { programme: prog, jour, origine, date, exercices, dureeMin: dureeEstimeeMin(exercices), enCours: reprise, semaineAllegee };
}

export interface ResumeHistorique {
  id: string;
  debutA: string;
  nom: string;
  dureeMin: number;
  nbSeries: number;
  tonnageKg: number;
  // Début des notes de la séance (null sans note) et nombre de supersets de sa journée.
  notes: string | null;
  supersets: number;
}

export function nomSeance(prog: Programme | undefined, jourId: string): string {
  const jour = prog ? jourDe(prog, jourId) : undefined;
  return jour && prog ? `${prog.nom} · ${jour.nom}` : "Séance";
}

function supersetsDe(prog: Programme | undefined, jourId: string): number {
  const jour = prog ? jourDe(prog, jourId) : undefined;
  return jour?.creneaux.filter((c) => c.superset === "A").length ?? 0;
}

type LigneHistorique = Awaited<ReturnType<typeof seanceRepository.listerSeances>>[number];

function versResume(ligne: LigneHistorique, parId: Map<string, Programme>): ResumeHistorique {
  const { seance: s, nbSeries, tonnageKg, derniereSerieA } = ligne;
  const fin = s.finA ?? derniereSerieA;
  return {
    id: s.id,
    debutA: s.debutA.toISOString(),
    nom: nomSeance(parId.get(s.programmeId), s.jourId),
    dureeMin: dureeMin(s.debutA.toISOString(), fin ? fin.toISOString() : null, []),
    nbSeries,
    tonnageKg,
    notes: s.notes?.trim() ? s.notes : null,
    supersets: supersetsDe(parId.get(s.programmeId), s.jourId),
  };
}

export async function getHistorique(accountId: string): Promise<ResumeHistorique[]> {
  const [rows, programmes] = await Promise.all([
    seanceRepository.listerSeances(accountId, ENTRAINEMENT.HISTORIQUE_SEANCES_PAGE),
    programmesDuCompte(accountId),
  ]);
  const parId = new Map(programmes.map((p) => [p.id, p]));
  return rows.map((ligne) => versResume(ligne, parId));
}

export interface PageHistorique {
  seances: ResumeHistorique[];
  // Absent sur la dernière page ; à rendre tel quel pour obtenir la suivante.
  curseurSuivant?: string;
}

// Une page de l'historique, des plus récentes aux plus anciennes : on lit une séance de plus que demandé pour savoir s'il en reste.
export async function getHistoriquePage(accountId: string, saisie: unknown): Promise<PageHistorique> {
  const { curseur, limite = CONNECTEUR.LIMITE_DEFAUT } = lire(historiqueEntreeSchema, saisie);
  const apres = curseur ? decoderCurseur(curseur) : null;
  const [rows, programmes] = await Promise.all([
    seanceRepository.listerSeances(accountId, limite + 1, apres),
    programmesDuCompte(accountId),
  ]);
  const page = rows.slice(0, limite);
  const parId = new Map(programmes.map((p) => [p.id, p]));
  const derniere = page[page.length - 1];
  const reste = rows.length > limite && derniere;
  return {
    seances: page.map((ligne) => versResume(ligne, parId)),
    ...(reste ? { curseurSuivant: encoderCurseur({ debutA: derniere.seance.debutA, id: derniere.seance.id }) } : {}),
  };
}

export interface DetailSeance {
  id: string;
  debutA: string;
  nom: string;
  notes: string | null;
  bilan: Bilan;
}

// Ce que l'écran sait de chaque exercice fait : nom et nature (catalogue du compte), rôle dans un superset (journée du programme).
function descriptions(catalogue: CatalogueExercices, jour: JourProgramme | undefined): Map<string, DescriptionLigne> {
  const supersets = new Map<string, "A" | "B">();
  for (const c of jour?.creneaux ?? []) {
    if (c.superset) supersets.set(c.exerciceId, c.superset);
    if (c.superset && c.variante) supersets.set(c.variante.exerciceId, c.superset);
  }
  const resultat = new Map<string, DescriptionLigne>();
  for (const [id, ex] of catalogue) {
    resultat.set(id, { nom: ex.nom, unite: uniteDe(ex), aCocher: ex.aCocher ?? false, superset: supersets.get(id) ?? null });
  }
  return resultat;
}

// Un record s'y lit tel qu'il était ce jour-là : battre tout ce qui précède la séance.
export async function getDetailSeance(accountId: string, seanceId: string): Promise<DetailSeance | null> {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s || s.accountId !== accountId) return null;
  const series = await seanceRepository.seriesDeSeance(s.id, accountId);
  const ids = [...new Set(series.map((x) => x.exerciceId))];
  const [passees, catalogue, prog] = await Promise.all([
    seanceRepository.seriesPourRecords(accountId, ids, { exclureSeanceId: s.id, avant: s.debutA }),
    catalogueDuCompte(accountId),
    programmeDuCompte(accountId, s.programmeId),
  ]);
  const records = new Map(ids.map((id) => [id, meilleureE1rm(passees.filter((p) => p.exerciceId === id))]));
  const bilan = bilanSeance(s.debutA.toISOString(), s.finA?.toISOString() ?? null, series.map(versCarnet), records);
  return {
    id: s.id,
    debutA: s.debutA.toISOString(),
    nom: nomSeance(prog ?? undefined, s.jourId),
    notes: s.notes,
    bilan: decrireBilan(bilan, descriptions(catalogue, prog ? jourDe(prog, s.jourId) : undefined)),
  };
}

export async function getProgrammeActif(accountId: string): Promise<string | null> {
  return (await seanceRepository.findProgramme(accountId))?.programmeId ?? null;
}
