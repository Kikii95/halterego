import { SAISIE_SEANCE, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { SerieRecord } from "@/db/schema";
import { aUneVersionMaison, exerciceConnu } from "@/lib/training";
import {
  choixProgrammeSchema,
  notesSchema,
  paquetSeanceSchema,
  serieModifieeSchema,
  serieSchema,
  supprimerSeanceSchema,
  supprimerSerieSchema,
  terminerSchema,
  type PaquetSeance,
} from "@/lib/validation/seance";
import { seanceRepository, type SeanceComplete } from "../repositories/seance.repo";
import { catalogueDuCompte, lire, programmeDuCompte } from "./programmes.service";

// Écritures du carnet. Elles arrivent de la file hors ligne, parfois en retard, parfois deux fois :
// chacune est validée, bornée dans le temps et rejouable sans effet de bord.

// Ni du futur (horloge du téléphone en avance), ni d'un autre temps (file restée bloquée des semaines).
function instantPlausible(iso: string, maintenant: Date): Date {
  const date = new Date(iso);
  const retardMaxMs = SAISIE_SEANCE.RETARD_MAX_JOURS * TIME.HOURS_PER_DAY * TIME.MINUTES_PER_HOUR * TIME.MS_PER_MINUTE;
  const ecart = date.getTime() - maintenant.getTime();
  if (ecart > SAISIE_SEANCE.AVANCE_MAX_MS || ecart < -retardMaxMs) {
    throw new AppError("validation_error", "Date de séance hors de la plage acceptée");
  }
  return date;
}

async function seanceDuCompte(seanceId: string, accountId: string) {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s) throw new AppError("not_found", "Séance introuvable");
  if (s.accountId !== accountId) throw new AppError("forbidden", "Séance d'un autre compte");
  return s;
}

// La journée doit exister dans un programme du compte (code ou personnel).
// `exigerMaison` : le lieu « maison » d'une séance qui s'ouvre exige une version maison de la journée.
async function verifierJournee(accountId: string, programmeId: string, jourId: string, exigerMaison: boolean): Promise<void> {
  const prog = await programmeDuCompte(accountId, programmeId);
  if (!prog) throw new AppError("validation_error", "Programme inconnu");
  const jour = prog.jours.find((j) => j.id === jourId);
  if (!jour) throw new AppError("validation_error", "Journée inconnue");
  if (exigerMaison && !aUneVersionMaison(jour)) throw new AppError("validation_error", "Cette journée n'a pas de version maison");
}

// Un exercice est accepté s'il est dans le catalogue du compte : celui du code, ou l'un de ses exercices personnels.
async function verifierExercices(accountId: string, ids: readonly string[]): Promise<void> {
  const catalogue = await catalogueDuCompte(accountId);
  const inconnu = ids.find((id) => !exerciceConnu(id, catalogue));
  if (inconnu) throw new AppError("validation_error", "Exercice inconnu");
}

export async function choisirProgramme(accountId: string, saisie: unknown): Promise<void> {
  const { programmeId } = lire(choixProgrammeSchema, saisie);
  if (!(await programmeDuCompte(accountId, programmeId))) throw new AppError("validation_error", "Programme inconnu");
  await seanceRepository.choisirProgramme(accountId, programmeId);
}

// La première série reçue ouvre la séance : une séance commencée hors ligne n'existe côté serveur qu'avec elle.
// `debutA` peut être celui d'un jour passé (jusqu'à `RETARD_MAX_JOURS`) : le jour choisi se lit dans la séance.
export async function enregistrerSerie(accountId: string, saisie: unknown, maintenant = new Date()): Promise<void> {
  const { seance, serie } = lire(serieSchema, saisie);
  const debutA = instantPlausible(seance.debutA, maintenant);
  const faiteA = instantPlausible(serie.faiteA, maintenant);
  const ouverte = (await seanceRepository.findSeance(seance.id)) != null;
  await verifierJournee(accountId, seance.programmeId, seance.jourId, seance.maison && !ouverte);
  await verifierExercices(accountId, [serie.exerciceId]);
  await seanceRepository.ouvrirSeance({
    id: seance.id,
    accountId,
    programmeId: seance.programmeId,
    jourId: seance.jourId,
    debutA,
    maison: seance.maison,
  });
  await seanceDuCompte(seance.id, accountId);
  await seanceRepository.enregistrerSerie({ ...serie, seanceId: seance.id, accountId, faiteA });
}

export async function terminerSeance(accountId: string, saisie: unknown, maintenant = new Date()): Promise<void> {
  const { seanceId, finA } = lire(terminerSchema, saisie);
  const fin = instantPlausible(finA, maintenant);
  await seanceDuCompte(seanceId, accountId);
  await seanceRepository.terminerSeance(seanceId, accountId, fin);
}

// Corrige ou ajoute une série sur une séance déjà en base, sans la borne de retard des saisies du carnet : le détail d'une
// séance passée peut dater de plus de RETARD_MAX_JOURS. Même id = même série ; une nouvelle série est datée juste après la dernière,
// sans jamais dépasser la fin de la séance (la durée du bilan ne change pas) ni l'instant présent.
export async function modifierSerie(accountId: string, saisie: unknown, maintenant = new Date()): Promise<void> {
  const { seanceId, serie } = lire(serieModifieeSchema, saisie);
  const seance = await seanceDuCompte(seanceId, accountId);
  await verifierExercices(accountId, [serie.exerciceId]);
  const series = await seanceRepository.seriesDeSeance(seanceId, accountId);
  const existante = series.find((s) => s.id === serie.id);
  if (!existante && (await seanceRepository.serieExiste(serie.id))) throw new AppError("conflict", "Série d'une autre séance");
  const derniereA = series.reduce((max, s) => Math.max(max, s.faiteA.getTime()), seance.debutA.getTime());
  const bornes = [derniereA + TIME.MS_PER_MINUTE, maintenant.getTime(), ...(seance.finA ? [seance.finA.getTime()] : [])];
  const faiteA = existante?.faiteA ?? new Date(Math.min(...bornes));
  await seanceRepository.enregistrerSerie({ ...serie, seanceId, accountId, faiteA });
}

export async function supprimerSerie(accountId: string, saisie: unknown): Promise<void> {
  const { serieId } = lire(supprimerSerieSchema, saisie);
  await seanceRepository.supprimerSerie(serieId, accountId);
}

// Rejouable : la dernière écriture gagne, vide ou `null` efface.
export async function ecrireNotes(accountId: string, saisie: unknown): Promise<void> {
  const { seanceId, notes } = lire(notesSchema, saisie);
  const trouvee = await seanceRepository.ecrireNotes(seanceId, accountId, notes ? notes : null);
  if (!trouvee) throw new AppError("not_found", "Séance introuvable");
}

const iso = (date: Date) => date.toISOString();

function versPaquet({ seance, series }: SeanceComplete): PaquetSeance {
  const { id, programmeId, jourId, debutA, finA, notes, maison, createdAt } = seance;
  return {
    seance: { id, programmeId, jourId, debutA: iso(debutA), finA: finA ? iso(finA) : null, notes, maison, createdAt: iso(createdAt) },
    series: series.map((s: SerieRecord) => ({
      id: s.id,
      seanceId: s.seanceId,
      exerciceId: s.exerciceId,
      position: s.position,
      numero: s.numero,
      chargeKg: s.chargeKg,
      reps: s.reps,
      faiteA: iso(s.faiteA),
      updatedAt: iso(s.updatedAt),
    })),
  };
}

function depuisPaquet(accountId: string, { seance, series }: PaquetSeance): SeanceComplete {
  return {
    seance: {
      ...seance,
      accountId,
      debutA: new Date(seance.debutA),
      finA: seance.finA ? new Date(seance.finA) : null,
      createdAt: new Date(seance.createdAt),
    },
    series: series.map((s) => ({ ...s, accountId, faiteA: new Date(s.faiteA), updatedAt: new Date(s.updatedAt) })),
  };
}

// Suppression réelle (séries en cascade) : rend de quoi annuler, que l'écran renvoie à `restaurerSeance`.
export async function supprimerSeance(accountId: string, saisie: unknown): Promise<PaquetSeance> {
  const { seanceId } = lire(supprimerSeanceSchema, saisie);
  const paquet = await seanceRepository.supprimerSeance(seanceId, accountId);
  if (!paquet) throw new AppError("not_found", "Séance introuvable");
  return versPaquet(paquet);
}

function pasDuFutur(paquet: PaquetSeance, maintenant: Date): void {
  const dates = [paquet.seance.debutA, paquet.seance.finA, ...paquet.series.map((s) => s.faiteA)];
  const limite = maintenant.getTime() + SAISIE_SEANCE.AVANCE_MAX_MS;
  if (dates.some((d) => d != null && new Date(d).getTime() > limite)) {
    throw new AppError("validation_error", "Date de séance dans le futur");
  }
}

// Annule une suppression : réécrit la séance et ses séries avec leurs identifiants, sans doublon au rejeu.
// Vrai si la séance a été recréée ; faux si elle était déjà revenue. Le lieu stocké est repris tel quel : la version maison
// a pu être retirée depuis, ce qui ne doit pas empêcher d'annuler une suppression.
export async function restaurerSeance(accountId: string, saisie: unknown, maintenant = new Date()): Promise<boolean> {
  const paquet = lire(paquetSeanceSchema, saisie);
  pasDuFutur(paquet, maintenant);
  const existante = await seanceRepository.findSeance(paquet.seance.id);
  if (existante && existante.accountId !== accountId) throw new AppError("forbidden", "Séance d'un autre compte");
  await verifierJournee(accountId, paquet.seance.programmeId, paquet.seance.jourId, false);
  await verifierExercices(accountId, [...new Set(paquet.series.map((s) => s.exerciceId))]);
  return seanceRepository.restaurerSeance(depuisPaquet(accountId, paquet));
}
