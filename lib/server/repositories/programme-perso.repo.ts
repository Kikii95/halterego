import { and, asc, eq } from "drizzle-orm";
import {
  exercicePerso,
  programmePerso,
  type ExercicePersoRecord,
  type NewExercicePerso,
  type NewProgrammePerso,
  type ProgrammePersoRecord,
} from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB des exercices et programmes personnels (ADR-0005 §1). Les documents jsonb sont validés par le service.
// Les écritures ne réécrivent jamais une ligne existante : rejouer l'import n'ajoute rien, la donnée déjà là gagne.

export async function listerExercices(accountId: string, database: DB = defaultDb): Promise<ExercicePersoRecord[]> {
  return database.select().from(exercicePerso).where(eq(exercicePerso.accountId, accountId)).orderBy(asc(exercicePerso.nom), asc(exercicePerso.id));
}

export async function findExercice(accountId: string, id: string, database: DB = defaultDb): Promise<ExercicePersoRecord | null> {
  const [row] = await database
    .select()
    .from(exercicePerso)
    .where(and(eq(exercicePerso.accountId, accountId), eq(exercicePerso.id, id)))
    .limit(1);
  return row ?? null;
}

// Vrai si la ligne a été créée, faux si l'identifiant existait déjà pour ce compte.
export async function ajouterExercice(input: NewExercicePerso, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .insert(exercicePerso)
    .values(input)
    .onConflictDoNothing({ target: [exercicePerso.accountId, exercicePerso.id] })
    .returning({ id: exercicePerso.id });
  return rows.length > 0;
}

export async function listerProgrammes(accountId: string, database: DB = defaultDb): Promise<ProgrammePersoRecord[]> {
  return database.select().from(programmePerso).where(eq(programmePerso.accountId, accountId)).orderBy(asc(programmePerso.nom), asc(programmePerso.id));
}

export async function findProgrammePerso(accountId: string, id: string, database: DB = defaultDb): Promise<ProgrammePersoRecord | null> {
  const [row] = await database
    .select()
    .from(programmePerso)
    .where(and(eq(programmePerso.accountId, accountId), eq(programmePerso.id, id)))
    .limit(1);
  return row ?? null;
}

// Vrai si la ligne a été créée, faux si l'identifiant existait déjà pour ce compte.
export async function ajouterProgramme(input: NewProgrammePerso, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .insert(programmePerso)
    .values(input)
    .onConflictDoNothing({ target: [programmePerso.accountId, programmePerso.id] })
    .returning({ id: programmePerso.id });
  return rows.length > 0;
}

// Les mises à jour remplacent le contenu d'une ligne existante du compte ; rendent faux si elle n'existe pas.
type ChampsExercice = Omit<NewExercicePerso, "createdAt" | "updatedAt">;
type ChampsProgramme = Omit<NewProgrammePerso, "createdAt" | "updatedAt">;

export async function modifierExercice({ accountId, id, ...champs }: ChampsExercice, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .update(exercicePerso)
    .set({ ...champs, updatedAt: new Date() })
    .where(and(eq(exercicePerso.accountId, accountId), eq(exercicePerso.id, id)))
    .returning({ id: exercicePerso.id });
  return rows.length > 0;
}

export async function modifierProgramme({ accountId, id, ...champs }: ChampsProgramme, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .update(programmePerso)
    .set({ ...champs, updatedAt: new Date() })
    .where(and(eq(programmePerso.accountId, accountId), eq(programmePerso.id, id)))
    .returning({ id: programmePerso.id });
  return rows.length > 0;
}

// Aucune cascade : les séances et séries qui citent l'identifiant gardent leurs données.
export async function supprimerExercice(accountId: string, id: string, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .delete(exercicePerso)
    .where(and(eq(exercicePerso.accountId, accountId), eq(exercicePerso.id, id)))
    .returning({ id: exercicePerso.id });
  return rows.length > 0;
}

export async function supprimerProgramme(accountId: string, id: string, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .delete(programmePerso)
    .where(and(eq(programmePerso.accountId, accountId), eq(programmePerso.id, id)))
    .returning({ id: programmePerso.id });
  return rows.length > 0;
}

export const programmePersoRepository = {
  listerExercices,
  findExercice,
  ajouterExercice,
  listerProgrammes,
  findProgrammePerso,
  ajouterProgramme,
  modifierExercice,
  modifierProgramme,
  supprimerExercice,
  supprimerProgramme,
};
