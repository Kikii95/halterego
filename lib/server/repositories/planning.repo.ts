import { and, asc, eq, notInArray } from "drizzle-orm";
import { planningJour, type NewPlanningJour, type PlanningJourRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB du planning par jour de semaine (ADR-0005 §2) : 1 = lundi … 7 = dimanche, pas de ligne = repos.

export async function planningDuProgramme(accountId: string, programmeId: string, database: DB = defaultDb): Promise<PlanningJourRecord[]> {
  return database
    .select()
    .from(planningJour)
    .where(and(eq(planningJour.accountId, accountId), eq(planningJour.programmeId, programmeId)))
    .orderBy(asc(planningJour.jourSemaine));
}

// Choix de l'utilisateur : la dernière écriture gagne pour ce jour de la semaine.
export async function definirJour(input: NewPlanningJour, database: DB = defaultDb): Promise<void> {
  await database
    .insert(planningJour)
    .values(input)
    .onConflictDoUpdate({
      target: [planningJour.accountId, planningJour.programmeId, planningJour.jourSemaine],
      set: { jourId: input.jourId, updatedAt: new Date() },
    });
}

// Retour au repos : vrai si une ligne a été retirée.
export async function retirerJour(accountId: string, programmeId: string, jourSemaine: number, database: DB = defaultDb): Promise<boolean> {
  const rows = await database
    .delete(planningJour)
    .where(and(eq(planningJour.accountId, accountId), eq(planningJour.programmeId, programmeId), eq(planningJour.jourSemaine, jourSemaine)))
    .returning({ jour: planningJour.jourSemaine });
  return rows.length > 0;
}

// Tout le planning d'un programme (programme supprimé) : rend le nombre de lignes retirées.
export async function retirerPlanning(accountId: string, programmeId: string, database: DB = defaultDb): Promise<number> {
  const rows = await database
    .delete(planningJour)
    .where(and(eq(planningJour.accountId, accountId), eq(planningJour.programmeId, programmeId)))
    .returning({ jour: planningJour.jourSemaine });
  return rows.length;
}

// Les jours de semaine dont la journée n'existe plus dans le programme réécrit : `gardees` = les journées qui restent.
export async function retirerJoursHors(accountId: string, programmeId: string, gardees: readonly string[], database: DB = defaultDb): Promise<number> {
  const rows = await database
    .delete(planningJour)
    .where(and(eq(planningJour.accountId, accountId), eq(planningJour.programmeId, programmeId), notInArray(planningJour.jourId, [...gardees])))
    .returning({ jour: planningJour.jourSemaine });
  return rows.length;
}

// Import : un jour déjà planifié dans HaltèrEgo n'est jamais réécrit. Rend le nombre de lignes créées.
export async function ajouterJours(lignes: readonly NewPlanningJour[], database: DB = defaultDb): Promise<number> {
  if (lignes.length === 0) return 0;
  const rows = await database
    .insert(planningJour)
    .values([...lignes])
    .onConflictDoNothing({ target: [planningJour.accountId, planningJour.programmeId, planningJour.jourSemaine] })
    .returning({ jour: planningJour.jourSemaine });
  return rows.length;
}

// Export des données : tout le planning du compte, tous programmes confondus.
export async function toutLePlanning(accountId: string, database: DB = defaultDb): Promise<PlanningJourRecord[]> {
  return database
    .select()
    .from(planningJour)
    .where(eq(planningJour.accountId, accountId))
    .orderBy(asc(planningJour.programmeId), asc(planningJour.jourSemaine));
}

export const planningRepository = { planningDuProgramme, definirJour, retirerJour, retirerPlanning, retirerJoursHors, ajouterJours, toutLePlanning };
