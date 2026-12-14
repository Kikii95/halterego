import { AppError } from "@/core/errors";
import type { SeanceAProposerRecord } from "@/db/schema";
import { filtrerFiches, lireFiche, lireFiches, type Fiche } from "@/lib/propositions/fiche";
import { texteFiche } from "@/lib/propositions/texte";
import { propositionEcritureSchema, type PropositionEcriture } from "@/lib/validation/proposition";
import type { DB } from "../repositories/base";
import { propositionRepository } from "../repositories/proposition.repo";

// Séances à proposer d'un compte : lecture tolérante par le moteur pur, écriture validée (import du carnet, connecteur).

export interface ListePropositions {
  fiches: Fiche[];
  ecartees: number;
}

export interface DetailProposition {
  fiche: Fiche;
  texte: string;
}

export interface ResultatEcriture {
  id: string;
  creee: boolean;
}

function document(ligne: SeanceAProposerRecord): Record<string, unknown> {
  const contenu = typeof ligne.contenu === "object" && ligne.contenu !== null ? ligne.contenu : {};
  return { ...contenu, id: ligne.id, titre: ligne.titre, creeA: ligne.creeA };
}

// La plus récente d'abord ; recherche sur le titre et le destinataire, sans accents ni casse.
export async function listerPropositions(accountId: string, options: { recherche?: string } = {}, database?: DB): Promise<ListePropositions> {
  const lignes = await propositionRepository.listerPropositions(accountId, database);
  const { fiches, ecartees } = lireFiches(lignes.map(document));
  return { fiches: filtrerFiches(fiches, options.recherche ?? ""), ecartees };
}

export async function detailProposition(accountId: string, id: string, database?: DB): Promise<DetailProposition> {
  const ligne = await propositionRepository.findProposition(accountId, id, database);
  const fiche = ligne ? lireFiche(document(ligne)) : null;
  if (!fiche) throw new AppError("not_found", "Séance à proposer introuvable");
  return { fiche, texte: texteFiche(fiche) };
}

// Idempotente par id : rejouée, elle met la fiche à jour sans doublon.
export async function ecrireProposition(accountId: string, entree: PropositionEcriture, database?: DB): Promise<ResultatEcriture> {
  const parsed = propositionEcritureSchema.safeParse(entree);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  const { id, titre, contenu, creeA } = parsed.data;
  const existante = await propositionRepository.findProposition(accountId, id, database);
  await propositionRepository.ecrireProposition({ accountId, id, titre, contenu: { ...contenu, titre }, ...(creeA ? { creeA } : {}) }, database);
  return { id, creee: existante === null };
}
