import { planningRepository } from "../repositories/planning.repo";
import { programmePersoRepository } from "../repositories/programme-perso.repo";
import { propositionRepository } from "../repositories/proposition.repo";
import { stockRepository } from "../repositories/stock.repo";

// Export des tables de la parité (ADR-0005 §9). Les documents jsonb sortent entiers, tels qu'ils sont stockés.

export async function chargerParite(accountId: string) {
  const [exercices, programmes, planning, stock, propositions] = await Promise.all([
    programmePersoRepository.listerExercices(accountId),
    programmePersoRepository.listerProgrammes(accountId),
    planningRepository.toutLePlanning(accountId),
    stockRepository.listerStock(accountId),
    propositionRepository.listerPropositions(accountId),
  ]);
  return {
    exercicesPerso: exercices.map(({ accountId: _compte, ...e }) => e),
    programmesPerso: programmes.map(({ accountId: _compte, ...p }) => p),
    planning: planning.map(({ accountId: _compte, ...j }) => j),
    stock: stock.map(({ accountId: _compte, ...p }) => p),
    seancesAProposer: propositions.map(({ accountId: _compte, ...s }) => s),
  };
}
