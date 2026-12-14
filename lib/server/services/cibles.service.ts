import { TIME } from "@/core/constants";
import type { BilanRecord, ProfilRecord } from "@/db/schema";
import {
  calculerCibles,
  cibleDuJour,
  decalerJour,
  entreeDepuisProfil,
  jourCalendaire,
  jourDeLaSemaine,
  type Cibles,
  type CibleDuJour,
  type ReglageCible,
} from "@/lib/nutrition";
import { planningRepository } from "../repositories/planning.repo";
import { seanceRepository } from "../repositories/seance.repo";

// Les cibles d'un jour : le profil, et la dépense du dernier bilan appliqué s'il y en a un.
// Un objectif changé après le bilan s'applique tout de suite : seule la dépense vient du bilan.
// Le réglage à la main du profil (ADR-0005 § 3) passe par le moteur `cibleDuJour`.

export function ciblesActives(profil: ProfilRecord, jour: string, bilan: BilanRecord | null): Cibles {
  const entree = entreeDepuisProfil(profil, jour);
  if (!bilan) return calculerCibles(entree);
  return calculerCibles({ ...entree, poidsKg: bilan.tendanceKg ?? entree.poidsKg }, { kcal: bilan.depenseRetenue, etapes: bilan.etapes });
}

export function reglageDuProfil(profil: ProfilRecord): ReglageCible {
  return { kcalManuelle: profil.kcalManuelle, proteinesManuellesG: profil.proteinesManuellesG, bonusSeanceKcal: profil.bonusSeanceKcal };
}

// La base en vigueur, bonus exclu : la cible réglée à la main si elle existe, sinon la calculée. C'est elle que le bilan
// compare aux apports (ADR-0005 § 3 b) ; la cible calculée reste affichée à côté, sans être appliquée.
export function baseEnVigueur(profil: ProfilRecord, jour: string, bilan: BilanRecord | null): CibleDuJour {
  return cibleDuJour(ciblesActives(profil, jour, bilan), reglageDuProfil(profil), false, entreeDepuisProfil(profil, jour));
}

// Jour de séance (ADR-0005 § 3, ligne 80) : une séance notée ce jour-là, ou un jour à venir (aujourd'hui compris)
// planifié dans le programme actif. Sans planning, seule la séance notée compte. Lu par les dépôts, pas par L07.
export async function estJourDeSeance(accountId: string, jour: string, timezone: string, aujourdHui: string): Promise<boolean> {
  const veille = new Date(`${decalerJour(jour, -1)}T00:00:00Z`);
  const debuts = await seanceRepository.debutsDepuis(accountId, veille);
  if (debuts.some((debut) => jourCalendaire(timezone, debut) === jour)) return true;
  if (jour < aujourdHui) return false;
  const actif = await seanceRepository.findProgramme(accountId);
  if (!actif) return false;
  const planning = await planningRepository.planningDuProgramme(accountId, actif.programmeId);
  const jourSemaine = jourDeLaSemaine(jour) || TIME.DAYS_PER_WEEK;
  return planning.some((ligne) => ligne.jourSemaine === jourSemaine);
}

export interface ContexteCible {
  profil: ProfilRecord;
  bilan: BilanRecord | null;
  timezone: string;
  aujourdHui: string;
}

// La cible retenue pour un jour : calculée, ou réglée à la main avec le bonus d'un jour de séance.
export async function cibleDuJourDuCompte(accountId: string, jour: string, contexte: ContexteCible): Promise<CibleDuJour> {
  const { profil, bilan, timezone, aujourdHui } = contexte;
  const reglage = reglageDuProfil(profil);
  const calculee = ciblesActives(profil, jour, bilan);
  const entree = entreeDepuisProfil(profil, jour);
  const jourDeSeance = reglage.kcalManuelle != null && (await estJourDeSeance(accountId, jour, timezone, aujourdHui));
  return cibleDuJour(calculee, reglage, jourDeSeance, entree);
}
