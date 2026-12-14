import { PLANNING, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import { decalerJour, dernierJourSemaine, jourCalendaire } from "@/lib/nutrition";
import { semaine, type JourDeLaSemaine, type PlanningSemaine, type SeanceDuJour } from "@/lib/training";
import { definirJourSchema, retirerJourSchema } from "@/lib/validation/programme";
import { planningRepository } from "../repositories/planning.repo";
import { seanceRepository } from "../repositories/seance.repo";
import { fuseauDuCompte } from "./fuseau";
import { lire, programmeDuCompte } from "./programmes.service";

// Planning par jour de semaine (ADR-0005 § 2) : 1 = lundi … 7 = dimanche, pas de ligne = repos.
// Il est rangé par programme : changer de programme puis revenir retrouve le sien.

export async function planningDuProgramme(accountId: string, programmeId: string): Promise<PlanningSemaine> {
  const lignes = await planningRepository.planningDuProgramme(accountId, programmeId);
  return new Map(lignes.map((l) => [l.jourSemaine, l.jourId]));
}

async function programmeExistant(accountId: string, programmeId: string) {
  const prog = await programmeDuCompte(accountId, programmeId);
  if (!prog) throw new AppError("validation_error", "Programme inconnu");
  return prog;
}

// La dernière écriture gagne pour ce jour de la semaine.
export async function definirJourPlanning(accountId: string, saisie: unknown): Promise<void> {
  const { programmeId, jourSemaine, jourId } = lire(definirJourSchema, saisie);
  const prog = await programmeExistant(accountId, programmeId);
  if (!prog.jours.some((j) => j.id === jourId)) throw new AppError("validation_error", "Journée inconnue");
  await planningRepository.definirJour({ accountId, programmeId, jourSemaine, jourId });
}

// Retour au repos ; vrai si le jour était planifié.
export async function retirerJourPlanning(accountId: string, saisie: unknown): Promise<boolean> {
  const { programmeId, jourSemaine } = lire(retirerJourSchema, saisie);
  await programmeExistant(accountId, programmeId);
  return planningRepository.retirerJour(accountId, programmeId, jourSemaine);
}

// Séances rangées par jour calendaire du compte ; une journée sans séance est absente.
async function seancesParJour(accountId: string, lundi: string, timezone: string) {
  const marge = TIME.MS_PER_MINUTE * TIME.MINUTES_PER_HOUR * TIME.HOURS_PER_DAY;
  const depuis = new Date(new Date(`${lundi}T00:00:00Z`).getTime() - marge);
  const avant = new Date(new Date(`${decalerJour(lundi, TIME.DAYS_PER_WEEK)}T00:00:00Z`).getTime() + marge);
  const rangees = new Map<string, SeanceDuJour[]>();
  for (const s of await seanceRepository.seancesEntre(accountId, depuis, avant)) {
    const jour = jourCalendaire(timezone, s.debutA);
    rangees.set(jour, [...(rangees.get(jour) ?? []), { id: s.id, terminee: s.finA != null }]);
  }
  return rangees;
}

export interface VueSemaine {
  programmeId: string;
  programmeNom: string;
  // Les journées du programme actif : ce qu'un jour de semaine peut prévoir.
  jours: { id: string; nom: string }[];
  bande: JourDeLaSemaine[];
  aujourdHui: string;
}

// La semaine en cours (lundi à dimanche) du programme actif : bande calculée par le moteur et journées à planifier.
// Sans programme actif, il n'y a rien à planifier : null.
export async function vueDeLaSemaine(accountId: string, maintenant = new Date()): Promise<VueSemaine | null> {
  const actif = await seanceRepository.findProgramme(accountId);
  const prog = actif ? await programmeDuCompte(accountId, actif.programmeId) : null;
  if (!prog) return null;
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone, maintenant);
  const lundi = dernierJourSemaine(aujourdHui, PLANNING.LUNDI);
  const planning = await planningDuProgramme(accountId, prog.id);
  const bande = semaine(aujourdHui, await seancesParJour(accountId, lundi, timezone), planning);
  return { programmeId: prog.id, programmeNom: prog.nom, jours: prog.jours.map((j) => ({ id: j.id, nom: j.nom })), bande, aujourdHui };
}

// La bande de la semaine en cours ; sans programme actif, tout est repos.
export async function bandeDeLaSemaine(accountId: string, maintenant = new Date()): Promise<JourDeLaSemaine[]> {
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone, maintenant);
  const actif = await seanceRepository.findProgramme(accountId);
  const planning = actif ? await planningDuProgramme(accountId, actif.programmeId) : new Map<number, string>();
  const lundi = dernierJourSemaine(aujourdHui, PLANNING.LUNDI);
  return semaine(aujourdHui, await seancesParJour(accountId, lundi, timezone), planning);
}
