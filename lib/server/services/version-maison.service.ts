import { AppError } from "@/core/errors";
import { programme as programmeDuCode } from "@/lib/training";
import { joursDocumentSchema, versionMaisonSchema } from "@/lib/validation/programme";
import { programmePersoRepository } from "../repositories/programme-perso.repo";
import { transactionRepository } from "../repositories/transaction.repo";
import { catalogueDuCompte, exercicesCites, lire } from "./programmes.service";

// Version maison d'une journée (ADR-0006) : pose ou remplace la liste de créneaux au poids du corps d'une journée
// d'un programme personnel. Rejouable : le même appel redonne le même état. Jamais de retrait ici (ADR-0004).

export interface BilanVersionMaison {
  programmeId: string;
  jourId: string;
  creneaux: number;
  remplacee: boolean;
}

export async function ecrireVersionMaison(accountId: string, saisie: unknown): Promise<BilanVersionMaison> {
  const { programmeId, jourId, creneaux } = lire(versionMaisonSchema, saisie);
  if (programmeDuCode(programmeId)) throw new AppError("validation_error", "Un programme du code n'a pas de version maison");
  const catalogue = await catalogueDuCompte(accountId);
  const inconnu = exercicesCites({ jours: [{ creneaux }] }).find((id) => !catalogue.has(id));
  if (inconnu) throw new AppError("validation_error", `Exercice inconnu : ${inconnu}`);
  return transactionRepository.dansUneTransaction(async (tx) => {
    const ligne = await programmePersoRepository.findProgrammePerso(accountId, programmeId, tx);
    if (!ligne) throw new AppError("not_found", "Programme introuvable");
    const lus = joursDocumentSchema.safeParse(ligne.jours);
    if (!lus.success) throw new AppError("internal_error", `Programme personnel illisible : ${programmeId}`);
    const jour = lus.data.find((j) => j.jourId === jourId);
    if (!jour) throw new AppError("not_found", "Journée introuvable");
    const remplacee = (jour.maison?.length ?? 0) > 0;
    const jours = lus.data.map((j) => (j.jourId === jourId ? { ...j, maison: creneaux } : j));
    const { nom, description, seancesParSemaine } = ligne;
    await programmePersoRepository.modifierProgramme({ accountId, id: programmeId, nom, description, seancesParSemaine, jours }, tx);
    return { programmeId, jourId, creneaux: creneaux.length, remplacee };
  });
}
