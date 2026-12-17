import { and, asc, between, count, desc, eq, exists, inArray, gte, isNull, lt, max, ne, or, sql } from "drizzle-orm";
import { ENTRAINEMENT } from "@/core/constants";
import {
  programmeActif,
  seance,
  serie,
  type NewSeance,
  type NewSerie,
  type ProgrammeActifRecord,
  type SeanceRecord,
  type SerieRecord,
} from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB des séances. Toutes les écritures sont rejouables : la file hors ligne peut renvoyer la même deux fois.

export async function findProgramme(accountId: string, database: DB = defaultDb): Promise<ProgrammeActifRecord | null> {
  const [row] = await database.select().from(programmeActif).where(eq(programmeActif.accountId, accountId)).limit(1);
  return row ?? null;
}

export async function choisirProgramme(accountId: string, programmeId: string, database: DB = defaultDb): Promise<void> {
  await database
    .insert(programmeActif)
    .values({ accountId, programmeId })
    .onConflictDoUpdate({ target: programmeActif.accountId, set: { programmeId, choisiA: new Date() } });
}

export async function findSeance(id: string, database: DB = defaultDb): Promise<SeanceRecord | null> {
  const [row] = await database.select().from(seance).where(eq(seance.id, id)).limit(1);
  return row ?? null;
}

// Crée la séance si elle n'existe pas encore (première série reçue) ; ne réécrit jamais une séance existante.
export async function ouvrirSeance(input: NewSeance, database: DB = defaultDb): Promise<void> {
  await database.insert(seance).values(input).onConflictDoNothing({ target: seance.id });
}

// Import : une séance ou une série déjà dans HaltèrEgo n'est jamais réécrite. Rendent le nombre de lignes créées.
export async function ajouterSeances(seances: readonly NewSeance[], database: DB = defaultDb): Promise<number> {
  if (seances.length === 0) return 0;
  const rows = await database.insert(seance).values([...seances]).onConflictDoNothing({ target: seance.id }).returning({ id: seance.id });
  return rows.length;
}

export async function ajouterSeries(series: readonly NewSerie[], database: DB = defaultDb): Promise<number> {
  if (series.length === 0) return 0;
  const rows = await database.insert(serie).values([...series]).onConflictDoNothing({ target: serie.id }).returning({ id: serie.id });
  return rows.length;
}

export async function terminerSeance(id: string, accountId: string, finA: Date, database: DB = defaultDb): Promise<void> {
  await database
    .update(seance)
    .set({ finA })
    .where(and(eq(seance.id, id), eq(seance.accountId, accountId), isNull(seance.finA)));
}

// Même id = même série : le rejeu corrige la charge et les reps, et ne touche jamais la série d'un autre compte.
export async function enregistrerSerie(input: NewSerie, database: DB = defaultDb): Promise<void> {
  await database
    .insert(serie)
    .values(input)
    .onConflictDoUpdate({
      target: serie.id,
      set: { chargeKg: input.chargeKg, reps: input.reps, faiteA: input.faiteA, updatedAt: new Date() },
      setWhere: eq(serie.accountId, input.accountId),
    });
}

// Vrai si l'identifiant est déjà pris, tous comptes confondus (pour ne jamais rattacher une série d'ailleurs).
export async function serieExiste(id: string, database: DB = defaultDb): Promise<boolean> {
  const rows = await database.select({ id: serie.id }).from(serie).where(eq(serie.id, id)).limit(1);
  return rows.length > 0;
}

export async function supprimerSerie(id: string, accountId: string, database: DB = defaultDb): Promise<void> {
  await database.delete(serie).where(and(eq(serie.id, id), eq(serie.accountId, accountId)));
}

// Notes libres de la séance : dernière écriture gagne ; `null` les efface. Vrai si la séance du compte existe.
export async function ecrireNotes(id: string, accountId: string, notes: string | null, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .update(seance)
    .set({ notes })
    .where(and(eq(seance.id, id), eq(seance.accountId, accountId)))
    .returning({ id: seance.id });
  return rows.length > 0;
}

export interface SeanceComplete {
  seance: SeanceRecord;
  series: SerieRecord[];
}

// Suppression réelle (ADR-0005 §6) : rend la séance et ses séries, de quoi la recréer telle quelle par `restaurerSeance`.
export async function supprimerSeance(id: string, accountId: string, database: DB = defaultDb): Promise<SeanceComplete | null> {
  return database.transaction(async (tx) => {
    // Même cast que transaction.repo.ts : la transaction Drizzle offre l'API de requête de DB sans en être le type.
    const series = await seriesDeSeance(id, accountId, tx as unknown as DB);
    const [supprimee] = await tx
      .delete(seance)
      .where(and(eq(seance.id, id), eq(seance.accountId, accountId)))
      .returning();
    return supprimee ? { seance: supprimee, series } : null;
  });
}

// Réécrit une séance supprimée avec ses identifiants : rejouable, sans doublon. Vrai si la séance a été recréée.
export async function restaurerSeance(paquet: SeanceComplete, database: DB = defaultDb): Promise<boolean> {
  return database.transaction(async (tx) => {
    const creees = await tx.insert(seance).values(paquet.seance).onConflictDoNothing({ target: seance.id }).returning({ id: seance.id });
    if (paquet.series.length > 0) await tx.insert(serie).values(paquet.series).onConflictDoNothing({ target: serie.id });
    return creees.length > 0;
  });
}

// La dernière séance où au moins une série a été notée (rotation du programme, reprise d'une séance en cours).
export async function derniereSeance(accountId: string, database: DB = defaultDb): Promise<SeanceRecord | null> {
  const avecSeries = exists(database.select({ un: sql`1` }).from(serie).where(eq(serie.seanceId, seance.id)));
  const [row] = await database
    .select()
    .from(seance)
    .where(and(eq(seance.accountId, accountId), avecSeries))
    .orderBy(desc(seance.debutA))
    .limit(1);
  return row ?? null;
}

export async function seriesDeSeance(seanceId: string, accountId: string, database: DB = defaultDb): Promise<SerieRecord[]> {
  return database
    .select()
    .from(serie)
    .where(and(eq(serie.seanceId, seanceId), eq(serie.accountId, accountId)))
    .orderBy(asc(serie.position), asc(serie.numero));
}

// `maison` : la progression de la salle et celle de la maison ne se mélangent jamais.
export interface FiltrePassees {
  exclureSeanceId: string | null;
  limite: number;
  maison: boolean;
}

// Séries passées des exercices donnés, les plus récentes d'abord (hors séance en cours), bornées, d'un seul lieu.
export async function seriesPassees(
  accountId: string,
  exerciceIds: string[],
  filtre: FiltrePassees,
  database: DB = defaultDb,
): Promise<SerieRecord[]> {
  if (exerciceIds.length === 0) return [];
  const filtres = [eq(serie.accountId, accountId), inArray(serie.exerciceId, exerciceIds), eq(seance.maison, filtre.maison)];
  if (filtre.exclureSeanceId) filtres.push(ne(serie.seanceId, filtre.exclureSeanceId));
  const rows = await database.select({ serie }).from(serie).innerJoin(seance, eq(seance.id, serie.seanceId))
    .where(and(...filtres)).orderBy(desc(serie.faiteA)).limit(filtre.limite);
  return rows.map((r) => r.serie);
}

export interface FiltreRecords {
  exclureSeanceId?: string | null;
  avant?: Date;
}

// Les séries qui comptent pour un record d'e1RM (1 à 12 reps), sans borne de date : le record est historique.
export async function seriesPourRecords(
  accountId: string,
  exerciceIds: string[],
  filtre: FiltreRecords,
  database: DB = defaultDb,
): Promise<Pick<SerieRecord, "exerciceId" | "chargeKg" | "reps">[]> {
  if (exerciceIds.length === 0) return [];
  const filtres = [
    eq(serie.accountId, accountId),
    inArray(serie.exerciceId, exerciceIds),
    between(serie.reps, 1, ENTRAINEMENT.E1RM_REPS_MAX),
  ];
  if (filtre.exclureSeanceId) filtres.push(ne(serie.seanceId, filtre.exclureSeanceId));
  if (filtre.avant) filtres.push(lt(serie.faiteA, filtre.avant));
  return database
    .select({ exerciceId: serie.exerciceId, chargeKg: serie.chargeKg, reps: serie.reps })
    .from(serie)
    .where(and(...filtres));
}

export interface ResumeSeance {
  seance: SeanceRecord;
  nbSeries: number;
  tonnageKg: number;
  derniereSerieA: Date | null;
}

// Position d'une séance dans l'historique (plus récentes d'abord, l'id départage deux débuts identiques).
export interface PositionSeance {
  debutA: Date;
  id: string;
}

// `apres` : ne rend que les séances qui suivent cette position dans l'ordre de l'historique.
export async function listerSeances(
  accountId: string,
  limite: number,
  apres: PositionSeance | null = null,
  database: DB = defaultDb,
): Promise<ResumeSeance[]> {
  const suite = apres
    ? or(lt(seance.debutA, apres.debutA), and(eq(seance.debutA, apres.debutA), lt(seance.id, apres.id)))
    : undefined;
  const rows = await database
    .select({
      seance,
      nbSeries: count(serie.id),
      tonnageKg: sql<number>`coalesce(sum(${serie.chargeKg} * ${serie.reps}), 0)`.mapWith(Number),
      derniereSerieA: max(serie.faiteA),
    })
    .from(seance)
    .innerJoin(serie, eq(serie.seanceId, seance.id))
    .where(and(eq(seance.accountId, accountId), suite))
    .groupBy(seance.id)
    .orderBy(desc(seance.debutA), desc(seance.id))
    .limit(limite);
  return rows;
}

// Débuts des séances depuis une date : les semaines d'entraînement comptées pour la semaine allégée.
export async function debutsDepuis(accountId: string, depuis: Date, database: DB = defaultDb): Promise<Date[]> {
  const rows = await database
    .select({ debutA: seance.debutA })
    .from(seance)
    .where(and(eq(seance.accountId, accountId), gte(seance.debutA, depuis)));
  return rows.map((r) => r.debutA);
}

export interface SeanceDeLaPeriode {
  id: string;
  debutA: Date;
  finA: Date | null;
}

// Les séances commencées dans [depuis, avant[ : la bande de la semaine (faite, en cours) se calcule dessus.
export async function seancesEntre(accountId: string, depuis: Date, avant: Date, database: DB = defaultDb): Promise<SeanceDeLaPeriode[]> {
  return database
    .select({ id: seance.id, debutA: seance.debutA, finA: seance.finA })
    .from(seance)
    .where(and(eq(seance.accountId, accountId), gte(seance.debutA, depuis), lt(seance.debutA, avant)))
    .orderBy(asc(seance.debutA));
}

export async function toutPourExport(accountId: string, database: DB = defaultDb) {
  const [programme, seances, series] = await Promise.all([
    findProgramme(accountId, database),
    database.select().from(seance).where(eq(seance.accountId, accountId)).orderBy(asc(seance.debutA)),
    database.select().from(serie).where(eq(serie.accountId, accountId)).orderBy(asc(serie.faiteA)),
  ]);
  return { programme, seances, series };
}

// Les séances d'un programme commencées dans [depuis, avant[, les plus récentes d'abord : le jour du compte se juge dans le service.
export async function seancesDuProgrammeEntre(
  accountId: string,
  programmeId: string,
  depuis: Date,
  avant: Date,
  database: DB = defaultDb,
): Promise<SeanceRecord[]> {
  return database
    .select()
    .from(seance)
    .where(and(eq(seance.accountId, accountId), eq(seance.programmeId, programmeId), gte(seance.debutA, depuis), lt(seance.debutA, avant)))
    .orderBy(desc(seance.debutA), desc(seance.id));
}

export const seanceRepository = {
  debutsDepuis,
  seancesEntre,
  seancesDuProgrammeEntre,
  findProgramme,
  choisirProgramme,
  findSeance,
  ouvrirSeance,
  ajouterSeances,
  ajouterSeries,
  terminerSeance,
  enregistrerSerie,
  serieExiste,
  supprimerSerie,
  ecrireNotes,
  supprimerSeance,
  restaurerSeance,
  derniereSeance,
  seriesDeSeance,
  seriesPassees,
  seriesPourRecords,
  listerSeances,
  toutPourExport,
};
