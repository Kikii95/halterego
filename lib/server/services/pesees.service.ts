import { lire } from "./programmes.service";
import { peseesEntreeSchema } from "@/lib/validation/connecteur";
import { journalRepository } from "../repositories/journal.repo";

// Lecture des pesées d'une fenêtre de dates (connecteur Claude) : une pesée par jour, la plus ancienne d'abord.

export interface PeseeDuJour {
  jour: string;
  poidsKg: number;
}

export async function lirePesees(accountId: string, saisie: unknown): Promise<PeseeDuJour[]> {
  const { du, au } = lire(peseesEntreeSchema, saisie);
  const lignes = await journalRepository.peseesEntre(accountId, du, au);
  return lignes.map(({ jour, poidsKg }) => ({ jour, poidsKg }));
}
