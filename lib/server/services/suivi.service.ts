import { ENTRAINEMENT, PLANNING, SUIVI_ENTRAINEMENT, SUIVI_REPAS, TIME } from "@/core/constants";
import { AppError } from "@/core/errors";
import { decalerJour, dernierJourSemaine, jourCalendaire, suiviMois, suiviSeptJours, type SuiviRepas } from "@/lib/nutrition";
import {
  progressionExercice as calculerProgression,
  semainesDuSuivi,
  uniteDe,
  type PointProgression,
  type SemaineSuivi,
  type Unite,
} from "@/lib/training";
import { progressionExerciceSchema, suiviEntrainementSchema, suiviRepasSchema } from "@/lib/validation/suivi";
import { seanceRepository } from "../repositories/seance.repo";
import { suiviRepository } from "../repositories/suivi.repo";
import { fuseauDuCompte } from "./fuseau";
import { planningDuProgramme } from "./planning.service";
import { catalogueDuCompte, lire } from "./programmes.service";

// Suivi calculé à la demande, à parité avec le carnet : séries par muscle et par semaine, progression d'un exercice,
// semaines passées, sept jours et mois de repas. Les définitions sont dans lib/training/suivi.ts et lib/nutrition/semaine-repas.ts.

const MS_PAR_JOUR = TIME.MS_PER_MINUTE * TIME.MINUTES_PER_HOUR * TIME.HOURS_PER_DAY;
const minuit = (jour: string) => new Date(`${jour}T00:00:00Z`);

export interface ExerciceSuivi {
  id: string;
  nom: string;
  unite: Unite;
}

export interface SuiviSeances {
  aujourdHui: string;
  // La semaine en cours d'abord ; une semaine sans séance est présente, à zéro.
  semaines: SemaineSuivi[];
  repereSeries: { min: number; max: number };
  // Exercices notés au moins une fois (cases à cocher exclues), le plus récemment fait d'abord.
  exercices: ExerciceSuivi[];
}

// Jours prévus au planning du programme actif (le carnet compare chaque semaine à ce nombre).
async function joursPrevus(accountId: string): Promise<number> {
  const actif = await seanceRepository.findProgramme(accountId);
  return actif ? (await planningDuProgramme(accountId, actif.programmeId)).size : 0;
}

export async function suiviEntrainement(accountId: string, saisie: unknown = {}, maintenant: Date = new Date()): Promise<SuiviSeances> {
  const { semaines } = lire(suiviEntrainementSchema, saisie);
  const fuseau = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(fuseau, maintenant);
  const lundi = dernierJourSemaine(aujourdHui, PLANNING.LUNDI);
  // Un jour de marge de chaque côté : le jour du compte se juge ensuite, dans son fuseau.
  const depuis = new Date(minuit(decalerJour(lundi, -(semaines - 1) * TIME.DAYS_PER_WEEK)).getTime() - MS_PAR_JOUR);
  const avant = new Date(minuit(decalerJour(lundi, TIME.DAYS_PER_WEEK)).getTime() + MS_PAR_JOUR);
  const [catalogue, series, prevues, notes] = await Promise.all([
    catalogueDuCompte(accountId),
    suiviRepository.seriesEntre(accountId, depuis, avant, SUIVI_ENTRAINEMENT.SERIES_SEMAINES_MAX),
    joursPrevus(accountId),
    suiviRepository.exercicesNotes(accountId, SUIVI_ENTRAINEMENT.EXERCICES_NOTES_MAX),
  ]);
  const exercices = notes.flatMap((n) => {
    const ex = catalogue.get(n.exerciceId);
    return ex && !ex.aCocher ? [{ id: ex.id, nom: ex.nom, unite: uniteDe(ex) }] : [];
  });
  return {
    aujourdHui,
    semaines: semainesDuSuivi(series, catalogue, { aujourdHui, fuseau, semaines, prevues }),
    repereSeries: { min: ENTRAINEMENT.VOLUME_CIBLE_SERIES.MIN, max: ENTRAINEMENT.VOLUME_CIBLE_SERIES.MAX },
    exercices,
  };
}

export interface ProgressionVue {
  exercice: ExerciceSuivi;
  // Une ligne par séance où l'exercice a une série, la plus récente d'abord.
  points: PointProgression[];
  meilleureChargeKg: number;
  meilleureE1rmKg: number | null;
  meilleureDureeS: number | null;
}

export async function progressionExercice(accountId: string, exerciceId: unknown): Promise<ProgressionVue> {
  const { exerciceId: id } = lire(progressionExerciceSchema, { exerciceId });
  const ex = (await catalogueDuCompte(accountId)).get(id);
  if (!ex) throw new AppError("not_found", "Exercice inconnu");
  if (ex.aCocher) throw new AppError("validation_error", "Une case à cocher n'a pas de progression");
  const [fuseau, series] = await Promise.all([
    fuseauDuCompte(accountId),
    suiviRepository.seriesDeLExercice(accountId, id, SUIVI_ENTRAINEMENT.SERIES_EXERCICE_MAX),
  ]);
  const points = calculerProgression(series, ex, fuseau);
  const meilleur = (valeur: (p: PointProgression) => number | null) => {
    const valeurs = points.flatMap((p) => valeur(p) ?? []);
    return valeurs.length > 0 ? Math.max(...valeurs) : null;
  };
  return {
    exercice: { id: ex.id, nom: ex.nom, unite: uniteDe(ex) },
    points,
    meilleureChargeKg: Math.max(0, ...points.map((p) => p.meilleureChargeKg)),
    meilleureE1rmKg: meilleur((p) => p.e1rmKg),
    meilleureDureeS: meilleur((p) => p.dureeMaxS),
  };
}

export interface SuiviRepasVue extends SuiviRepas {
  periode: "7j" | "mois";
  aujourdHui: string;
  // « AAAA-MM » pour la période « mois », null pour les sept jours.
  mois: string | null;
}

export async function suiviRepas(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<SuiviRepasVue> {
  const demande = lire(suiviRepasSchema, saisie);
  const aujourdHui = jourCalendaire(await fuseauDuCompte(accountId), maintenant);
  const mois = demande.periode === "mois" ? (demande.mois ?? aujourdHui.slice(0, SUIVI_REPAS.LONGUEUR_MOIS)) : null;
  if (mois && mois > aujourdHui.slice(0, SUIVI_REPAS.LONGUEUR_MOIS)) throw new AppError("validation_error", "Ce mois n'a pas commencé");
  const du = mois ? `${mois}-01` : decalerJour(aujourdHui, 1 - TIME.DAYS_PER_WEEK);
  const au = mois ? decalerJour(`${mois}-01`, SUIVI_REPAS.JOURS_MOIS_MAX) : aujourdHui;
  const lignes = await suiviRepository.lignesPourSuivi(accountId, du, au, SUIVI_REPAS.LIGNES_LECTURE_MAX);
  const calcul = mois ? suiviMois(lignes, mois, aujourdHui) : suiviSeptJours(lignes, aujourdHui);
  return { periode: demande.periode, aujourdHui, mois, ...calcul };
}
