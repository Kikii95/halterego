import { BILAN, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { BilanRecord, ProfilRecord } from "@/db/schema";
import {
  bilanHebdo,
  calculerCibles,
  decalerJour,
  dernierJourSemaine,
  entreeDepuisProfil,
  jourCalendaire,
  jourCourt,
  tendance,
  type BilanHebdo,
  type CibleDuJour,
  type DepenseReference,
  type PointTendance,
} from "@/lib/nutrition";
import { validationBilanSchema } from "@/lib/validation/bilan";
import { bilanRepository } from "../repositories/bilan.repo";
import { journalRepository } from "../repositories/journal.repo";
import { profilRepository } from "../repositories/profil.repo";
import { baseEnVigueur, cibleDuJourDuCompte } from "./cibles.service";
import { plateauxDuProgramme, semaineAllegeeJusquA, semainesSansAllegement, type PlateauExercice } from "./entrainement-suivi.service";
import { fuseauDuCompte } from "./fuseau";

// Le bilan du dimanche : calculé à la demande, figé quand tu le valides. Il porte sur la semaine qui finit au
// dernier dimanche passé (ou aujourd'hui si on est dimanche), avec les données jusqu'à la veille.

const { COURBE_JOURS, CHAUFFE_JOURS, FENETRE_MAX_JOURS, DIMANCHE } = BILAN;

async function calculer(accountId: string, profil: ProfilRecord, dimanche: string): Promise<BilanHebdo> {
  const veille = decalerJour(dimanche, -1);
  const [precedent, pesees, kcal] = await Promise.all([
    bilanRepository.bilanEnVigueur(accountId, veille),
    journalRepository.peseesEntre(accountId, decalerJour(dimanche, -(FENETRE_MAX_JOURS + CHAUFFE_JOURS)), veille),
    journalRepository.kcalParJour(accountId, decalerJour(dimanche, -FENETRE_MAX_JOURS), veille),
  ]);
  const depart = calculerCibles(entreeDepuisProfil(profil, dimanche));
  const reference: DepenseReference = precedent
    ? { kcal: precedent.depenseRetenue, origine: `bilan du ${jourCourt(precedent.jour)}` }
    : { kcal: depart.depenseDepart, origine: "dépense de départ" };
  return bilanHebdo({
    jour: dimanche,
    pesees: pesees.map((p) => ({ jour: p.jour, kg: p.poidsKg })),
    apports: new Map(kcal.map((k) => [k.jour, k.kcal])),
    profil: entreeDepuisProfil(profil, dimanche),
    precedente: reference,
    cibleActuelleKcal: baseEnVigueur(profil, veille, precedent).kcal,
  });
}

export interface SuiviEntrainement {
  plateaux: PlateauExercice[];
  semainesSansAllegement: number;
  semaineAllegee: string | null;
}

// Réglage à la main actif : la cible calculée est montrée, non appliquée, tant que « revenir au calcul » n'est pas choisi.
export interface CibleReglee {
  kcalManuelle: number | null;
  proteinesManuellesG: number | null;
  cibleCalculeeKcal: number;
}

export interface VueBilan {
  aujourdHui: string;
  dimanche: string;
  calcul: BilanHebdo;
  applique: BilanRecord | null;
  courbe: PointTendance[];
  cibles: CibleDuJour;
  cibleReglee: CibleReglee | null;
  entrainement: SuiviEntrainement;
  historique: BilanRecord[];
}

async function suiviEntrainement(accountId: string, timezone: string, aujourdHui: string, maintenant: Date): Promise<SuiviEntrainement> {
  const [plateaux, semaines, semaineAllegee] = await Promise.all([
    plateauxDuProgramme(accountId),
    semainesSansAllegement(accountId, timezone, maintenant),
    semaineAllegeeJusquA(accountId, aujourdHui),
  ]);
  return { plateaux, semainesSansAllegement: semaines, semaineAllegee };
}

export async function getBilan(accountId: string, maintenant: Date = new Date()): Promise<VueBilan | null> {
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone, maintenant);
  const dimanche = dernierJourSemaine(aujourdHui, DIMANCHE);
  const profil = await profilRepository.findByAccount(accountId);
  if (!profil) return null;
  const [calcul, enVigueur, pesees, entrainement, historique] = await Promise.all([
    calculer(accountId, profil, dimanche),
    bilanRepository.bilanEnVigueur(accountId, aujourdHui),
    journalRepository.peseesEntre(accountId, decalerJour(aujourdHui, -(COURBE_JOURS + CHAUFFE_JOURS)), aujourdHui),
    suiviEntrainement(accountId, timezone, aujourdHui, maintenant),
    bilanRepository.derniersBilans(accountId, BILAN.HISTORIQUE),
  ]);
  const cibles = await cibleDuJourDuCompte(accountId, aujourdHui, { profil, bilan: enVigueur, timezone, aujourdHui });
  return {
    aujourdHui,
    dimanche,
    calcul,
    applique: enVigueur?.jour === dimanche ? enVigueur : null,
    courbe: tendance(pesees.map((p) => ({ jour: p.jour, kg: p.poidsKg }))).slice(-COURBE_JOURS),
    cibles,
    cibleReglee:
      cibles.source === "manuelle"
        ? { kcalManuelle: profil.kcalManuelle, proteinesManuellesG: profil.proteinesManuellesG, cibleCalculeeKcal: cibles.cibleCalculeeKcal }
        : null,
    entrainement,
    historique,
  };
}

// Le dimanche à valider, s'il attend (et seulement après une première semaine de pesées : rien à dire avant).
export async function bilanEnAttente(accountId: string, maintenant: Date = new Date()): Promise<string | null> {
  const dimanche = dernierJourSemaine(jourCalendaire(await fuseauDuCompte(accountId), maintenant), DIMANCHE);
  const [enVigueur, premiere] = await Promise.all([bilanRepository.bilanEnVigueur(accountId, dimanche), journalRepository.premierePesee(accountId)]);
  if (enVigueur?.jour === dimanche || !premiere) return null;
  return premiere.jour <= decalerJour(dimanche, -TIME.DAYS_PER_WEEK) ? dimanche : null;
}

// Valider le bilan : tout est recalculé ici, le téléphone ne donne que le jour et deux choix.
export async function validerBilan(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<boolean> {
  const parsed = validationBilanSchema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Bilan invalide");
  const { jour, fatigue, semaineAllegee } = parsed.data;
  const dimanche = dernierJourSemaine(jourCalendaire(await fuseauDuCompte(accountId), maintenant), DIMANCHE);
  if (jour !== dimanche) throw new AppError("validation_error", "Ce bilan n'est plus celui de la semaine");
  const profil = await profilRepository.findByAccount(accountId);
  if (!profil) throw new AppError("not_found", "Profil à remplir d'abord");
  const c = await calculer(accountId, profil, dimanche);
  return bilanRepository.enregistrer({
    accountId,
    jour,
    tendanceKg: c.tendanceKg,
    depenseMesuree: c.mesure.mesuree ? c.mesure.kcal : null,
    depenseRetenue: c.depenseRetenue,
    kcal: c.cibles.kcal,
    proteinesG: c.cibles.proteinesG,
    lipidesG: c.cibles.lipidesG,
    glucidesG: c.cibles.glucidesG,
    fatigue,
    semaineAllegee,
    etapes: c.etapesDepense,
    explication: c.explication,
  });
}
