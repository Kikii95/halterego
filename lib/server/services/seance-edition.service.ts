import { jourDe, planJour, type ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { seanceRepository } from "../repositories/seance.repo";
import { catalogueDuCompte, programmeDuCompte } from "./programmes.service";
import { historique, nomSeance, versCarnet } from "./seance.service";

// Ce qu'il faut pour modifier une séance passée : ses séries et les exercices de sa journée de programme,
// y compris ceux qui n'ont pas encore de série (ils s'ajoutent depuis l'écran).

export interface EditionSeance {
  id: string;
  nom: string;
  debutA: string;
  notes: string | null;
  exercices: ExercicePlan[];
  series: SerieCarnet[];
}

export async function getEditionSeance(accountId: string, seanceId: string): Promise<EditionSeance | null> {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s || s.accountId !== accountId) return null;
  const [series, prog, catalogue] = await Promise.all([
    seanceRepository.seriesDeSeance(s.id, accountId),
    programmeDuCompte(accountId, s.programmeId),
    catalogueDuCompte(accountId),
  ]);
  const jour = prog ? jourDe(prog, s.jourId) : undefined;
  const exercices = jour ? planJour(jour, await historique(accountId, jour, s.id), { catalogue }) : [];
  return { id: s.id, nom: nomSeance(prog ?? undefined, s.jourId), debutA: s.debutA.toISOString(), notes: s.notes, exercices, series: series.map(versCarnet) };
}
