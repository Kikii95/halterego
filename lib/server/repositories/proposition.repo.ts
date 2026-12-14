import { and, desc, eq } from "drizzle-orm";
import { seanceAProposer, type NewSeanceAProposer, type SeanceAProposerRecord } from "@/db/schema";
import { defaultDb, type DB } from "./base";

// Accès DB des séances à proposer (ADR-0005 §7) : documents écrits par l'import puis par le connecteur.

export async function listerPropositions(accountId: string, database: DB = defaultDb): Promise<SeanceAProposerRecord[]> {
  return database
    .select()
    .from(seanceAProposer)
    .where(eq(seanceAProposer.accountId, accountId))
    .orderBy(desc(seanceAProposer.creeA), desc(seanceAProposer.id));
}

export async function findProposition(accountId: string, id: string, database: DB = defaultDb): Promise<SeanceAProposerRecord | null> {
  const [row] = await database
    .select()
    .from(seanceAProposer)
    .where(and(eq(seanceAProposer.accountId, accountId), eq(seanceAProposer.id, id)))
    .limit(1);
  return row ?? null;
}

// Rejouable : une fiche déjà présente n'est jamais réécrite. Rend le nombre de fiches créées.
export async function ajouterPropositions(fiches: readonly NewSeanceAProposer[], database: DB = defaultDb): Promise<number> {
  if (fiches.length === 0) return 0;
  const rows = await database
    .insert(seanceAProposer)
    .values([...fiches])
    .onConflictDoNothing({ target: [seanceAProposer.accountId, seanceAProposer.id] })
    .returning({ id: seanceAProposer.id });
  return rows.length;
}

// Création ou mise à jour d'une fiche par son id ; la date de création n'est reprise que si elle est fournie.
export async function ecrireProposition(fiche: NewSeanceAProposer, database: DB = defaultDb): Promise<void> {
  const miseAJour = { titre: fiche.titre, contenu: fiche.contenu, updatedAt: new Date(), ...(fiche.creeA ? { creeA: fiche.creeA } : {}) };
  await database
    .insert(seanceAProposer)
    .values(fiche)
    .onConflictDoUpdate({ target: [seanceAProposer.accountId, seanceAProposer.id], set: miseAJour });
}

export const propositionRepository = { listerPropositions, findProposition, ajouterPropositions, ecrireProposition };
