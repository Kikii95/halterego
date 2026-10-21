import type { z } from "zod";
import { SAISIE_SEANCE, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import {
  choixProgrammeSchema,
  serieSchema,
  supprimerSerieSchema,
  terminerSchema,
} from "@/lib/validation/seance";
import { seanceRepository } from "../repositories/seance.repo";

// Écritures du carnet. Elles arrivent de la file hors ligne, parfois en retard, parfois deux fois :
// chacune est validée, bornée dans le temps et rejouable sans effet de bord.

function lire<S extends z.ZodType>(schema: S, saisie: unknown): z.infer<S> {
  const parsed = schema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  return parsed.data;
}

// Ni du futur (horloge du téléphone en avance), ni d'un autre temps (file restée bloquée des semaines).
function instantPlausible(iso: string, maintenant: Date): Date {
  const date = new Date(iso);
  const retardMaxMs = SAISIE_SEANCE.RETARD_MAX_JOURS * TIME.HOURS_PER_DAY * TIME.MINUTES_PER_HOUR * TIME.MS_PER_MINUTE;
  const ecart = date.getTime() - maintenant.getTime();
  if (ecart > SAISIE_SEANCE.AVANCE_MAX_MS || ecart < -retardMaxMs) {
    throw new AppError("validation_error", "Date de séance hors de la plage acceptée");
  }
  return date;
}

async function seanceDuCompte(seanceId: string, accountId: string) {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s) throw new AppError("not_found", "Séance introuvable");
  if (s.accountId !== accountId) throw new AppError("forbidden", "Séance d'un autre compte");
  return s;
}

export async function choisirProgramme(accountId: string, saisie: unknown): Promise<void> {
  const { programmeId } = lire(choixProgrammeSchema, saisie);
  await seanceRepository.choisirProgramme(accountId, programmeId);
}

// La première série reçue ouvre la séance : une séance commencée hors ligne n'existe côté serveur qu'avec elle.
export async function enregistrerSerie(accountId: string, saisie: unknown, maintenant = new Date()): Promise<void> {
  const { seance, serie } = lire(serieSchema, saisie);
  const debutA = instantPlausible(seance.debutA, maintenant);
  const faiteA = instantPlausible(serie.faiteA, maintenant);
  await seanceRepository.ouvrirSeance({
    id: seance.id,
    accountId,
    programmeId: seance.programmeId,
    jourId: seance.jourId,
    debutA,
  });
  await seanceDuCompte(seance.id, accountId);
  await seanceRepository.enregistrerSerie({ ...serie, seanceId: seance.id, accountId, faiteA });
}

export async function terminerSeance(accountId: string, saisie: unknown, maintenant = new Date()): Promise<void> {
  const { seanceId, finA } = lire(terminerSchema, saisie);
  const fin = instantPlausible(finA, maintenant);
  await seanceDuCompte(seanceId, accountId);
  await seanceRepository.terminerSeance(seanceId, accountId, fin);
}

export async function supprimerSerie(accountId: string, saisie: unknown): Promise<void> {
  const { serieId } = lire(supprimerSerieSchema, saisie);
  await seanceRepository.supprimerSerie(serieId, accountId);
}
