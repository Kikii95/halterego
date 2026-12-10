import { ENTRAINEMENT, TIME } from "@/core/constants";
import type { SerieRecord } from "@/db/schema";
import {
  bilanSeance,
  dureeEstimeeMin,
  dureeMin,
  jourDe,
  meilleureE1rm,
  planJour,
  prochainJour,
  programme,
  type Bilan,
  type ExercicePlan,
  type HistoriqueExercice,
  type JourProgramme,
  type Programme,
} from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { jourCalendaire } from "@/lib/nutrition";
import { seanceRepository } from "../repositories/seance.repo";
import { seancesDeLExercice, semaineAllegeeJusquA } from "./entrainement-suivi.service";
import { fuseauDuCompte } from "./fuseau";

// Lecture des séances : la prochaine à faire (ou celle en cours), l'historique, le détail d'une séance.

export interface SeanceEnCours {
  id: string;
  debutA: string;
  series: SerieCarnet[];
}

export type EtatSeance =
  | { programme: null }
  | {
      programme: Programme;
      jour: JourProgramme;
      exercices: ExercicePlan[];
      dureeMin: number;
      enCours: SeanceEnCours | null;
      // Dernier jour de la semaine allégée en cours (séries divisées par deux), ou null.
      semaineAllegee: string | null;
    };

export function versCarnet(s: SerieRecord): SerieCarnet {
  const { id, exerciceId, position, numero, chargeKg, reps } = s;
  return { id, exerciceId, position, numero, chargeKg, reps, faiteA: s.faiteA.toISOString() };
}

// Par exercice : les séries de la dernière séance où il a été fait, et la meilleure e1RM de tout l'historique.
async function historique(
  accountId: string,
  jour: JourProgramme,
  exclureSeanceId: string | null,
): Promise<Map<string, HistoriqueExercice>> {
  const ids = [...new Set(jour.creneaux.map((c) => c.exerciceId))];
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

// En cours = pas terminée et une série notée il y a moins de 6 h (sinon : oubliée, elle part à l'historique).
async function seanceEnCours(accountId: string, maintenant: Date) {
  const derniere = await seanceRepository.derniereSeance(accountId);
  if (!derniere || derniere.finA) return { derniere, enCours: null };
  const series = await seanceRepository.seriesDeSeance(derniere.id, accountId);
  const derniereA = series.reduce((max, s) => Math.max(max, s.faiteA.getTime()), derniere.debutA.getTime());
  const limite = ENTRAINEMENT.SEANCE_EN_COURS_MAX_H * TIME.MINUTES_PER_HOUR * TIME.MS_PER_MINUTE;
  if (maintenant.getTime() - derniereA > limite) return { derniere, enCours: null };
  return {
    derniere,
    enCours: { id: derniere.id, debutA: derniere.debutA.toISOString(), series: series.map(versCarnet) },
  };
}

export async function getEtatSeance(accountId: string, maintenant = new Date()): Promise<EtatSeance> {
  const actif = await seanceRepository.findProgramme(accountId);
  const prog = actif ? programme(actif.programmeId) : undefined;
  if (!prog) return { programme: null };
  const { derniere, enCours } = await seanceEnCours(accountId, maintenant);
  const jourEnCours = enCours && derniere?.programmeId === prog.id ? jourDe(prog, derniere.jourId) : undefined;
  const dernierJour = derniere?.programmeId === prog.id ? derniere.jourId : null;
  const jour = jourEnCours ?? prochainJour(prog, dernierJour);
  const aujourdHui = jourCalendaire(await fuseauDuCompte(accountId), maintenant);
  const [passe, semaineAllegee] = await Promise.all([
    historique(accountId, jour, jourEnCours ? (enCours?.id ?? null) : null),
    semaineAllegeeJusquA(accountId, aujourdHui),
  ]);
  const exercices = planJour(jour, passe, { semaineAllegee: semaineAllegee != null });
  return {
    programme: prog,
    jour,
    exercices,
    dureeMin: dureeEstimeeMin(exercices),
    enCours: jourEnCours ? enCours : null,
    semaineAllegee,
  };
}

export interface ResumeHistorique {
  id: string;
  debutA: string;
  nom: string;
  dureeMin: number;
  nbSeries: number;
  tonnageKg: number;
}

function nomSeance(programmeId: string, jourId: string): string {
  const prog = programme(programmeId);
  const jour = prog ? jourDe(prog, jourId) : undefined;
  return jour && prog ? `${prog.nom} · ${jour.nom}` : "Séance";
}

export async function getHistorique(accountId: string): Promise<ResumeHistorique[]> {
  const rows = await seanceRepository.listerSeances(accountId, ENTRAINEMENT.HISTORIQUE_SEANCES_PAGE);
  return rows.map(({ seance: s, nbSeries, tonnageKg, derniereSerieA }) => {
    const fin = s.finA ?? derniereSerieA;
    return {
      id: s.id,
      debutA: s.debutA.toISOString(),
      nom: nomSeance(s.programmeId, s.jourId),
      dureeMin: dureeMin(s.debutA.toISOString(), fin ? fin.toISOString() : null, []),
      nbSeries,
      tonnageKg,
    };
  });
}

export interface DetailSeance {
  id: string;
  debutA: string;
  nom: string;
  bilan: Bilan;
}

// Un record s'y lit tel qu'il était ce jour-là : battre tout ce qui précède la séance.
export async function getDetailSeance(accountId: string, seanceId: string): Promise<DetailSeance | null> {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s || s.accountId !== accountId) return null;
  const series = await seanceRepository.seriesDeSeance(s.id, accountId);
  const ids = [...new Set(series.map((x) => x.exerciceId))];
  const passees = await seanceRepository.seriesPourRecords(accountId, ids, { exclureSeanceId: s.id, avant: s.debutA });
  const records = new Map(ids.map((id) => [id, meilleureE1rm(passees.filter((p) => p.exerciceId === id))]));
  const bilan = bilanSeance(s.debutA.toISOString(), s.finA?.toISOString() ?? null, series.map(versCarnet), records);
  return { id: s.id, debutA: s.debutA.toISOString(), nom: nomSeance(s.programmeId, s.jourId), bilan };
}

export async function getProgrammeActif(accountId: string): Promise<string | null> {
  return (await seanceRepository.findProgramme(accountId))?.programmeId ?? null;
}
