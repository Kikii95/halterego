import { and, asc, between, desc, eq, gte, lt, max } from "drizzle-orm";
import { ligneRepas, seance, serie, type LigneRepasRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Lectures du suivi : séries faites avec le début de leur séance, valeurs des lignes de repas. Toujours filtré par compte, toujours borné.

export interface SerieAvecDebut {
  seanceId: string;
  debutA: Date;
  exerciceId: string;
  chargeKg: number;
  reps: number;
}

const colonnesAvecDebut = {
  seanceId: serie.seanceId,
  debutA: seance.debutA,
  exerciceId: serie.exerciceId,
  chargeKg: serie.chargeKg,
  reps: serie.reps,
};

// Les séries des séances commencées dans [depuis, avant[, de la plus ancienne à la plus récente, au plus `limite`.
export async function seriesEntre(accountId: string, depuis: Date, avant: Date, limite: number, database: DB = defaultDb): Promise<SerieAvecDebut[]> {
  return database
    .select(colonnesAvecDebut)
    .from(serie)
    .innerJoin(seance, eq(seance.id, serie.seanceId))
    .where(and(eq(serie.accountId, accountId), eq(seance.accountId, accountId), gte(seance.debutA, depuis), lt(seance.debutA, avant)))
    .orderBy(asc(seance.debutA), asc(serie.position), asc(serie.numero))
    .limit(limite);
}

// Les séries d'un exercice avec le début de leur séance, les plus récentes d'abord, au plus `limite`.
export async function seriesDeLExercice(accountId: string, exerciceId: string, limite: number, database: DB = defaultDb): Promise<SerieAvecDebut[]> {
  return database
    .select(colonnesAvecDebut)
    .from(serie)
    .innerJoin(seance, eq(seance.id, serie.seanceId))
    .where(and(eq(serie.accountId, accountId), eq(seance.accountId, accountId), eq(serie.exerciceId, exerciceId)))
    .orderBy(desc(seance.debutA), desc(serie.position), desc(serie.numero))
    .limit(limite);
}

export interface ExerciceNote {
  exerciceId: string;
  dernierA: Date;
}

// Les exercices qui ont au moins une série, le plus récemment fait d'abord, au plus `limite`.
export async function exercicesNotes(accountId: string, limite: number, database: DB = defaultDb): Promise<ExerciceNote[]> {
  const dernierA = max(seance.debutA);
  const rows = await database
    .select({ exerciceId: serie.exerciceId, dernierA })
    .from(serie)
    .innerJoin(seance, eq(seance.id, serie.seanceId))
    .where(and(eq(serie.accountId, accountId), eq(seance.accountId, accountId)))
    .groupBy(serie.exerciceId)
    .orderBy(desc(dernierA), asc(serie.exerciceId))
    .limit(limite);
  return rows.flatMap((r) => (r.dernierA ? [{ exerciceId: r.exerciceId, dernierA: r.dernierA }] : []));
}

export type LigneDeSuivi = Pick<LigneRepasRecord, "jour" | "quantiteG" | "kcal" | "proteines" | "glucides" | "lipides">;

// Les valeurs nutritionnelles des lignes de [du, au], sans les noms : de quoi totaliser les jours, au plus `limite`.
export async function lignesPourSuivi(accountId: string, du: string, au: string, limite: number, database: DB = defaultDb): Promise<LigneDeSuivi[]> {
  return database
    .select({
      jour: ligneRepas.jour,
      quantiteG: ligneRepas.quantiteG,
      kcal: ligneRepas.kcal,
      proteines: ligneRepas.proteines,
      glucides: ligneRepas.glucides,
      lipides: ligneRepas.lipides,
    })
    .from(ligneRepas)
    .where(and(eq(ligneRepas.accountId, accountId), between(ligneRepas.jour, du, au)))
    .orderBy(asc(ligneRepas.jour))
    .limit(limite);
}

export const suiviRepository = { seriesEntre, seriesDeLExercice, exercicesNotes, lignesPourSuivi };
