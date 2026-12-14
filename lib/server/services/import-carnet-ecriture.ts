import { IMPORT_CARNET_ECRITURE, ISSUE_REGLAGE } from "@/core/constants";
import type { Conversion } from "@/lib/import/carnet/conversion";
import type { RapportImport } from "@/lib/import/carnet/rapport";
import { cibleManuelleSchema, tourBrasSchema } from "@/lib/validation/profil";
import type { ProfilRecord } from "@/db/schema";
import type { DB } from "../repositories/base";
import { journalRepository } from "../repositories/journal.repo";
import { planningRepository } from "../repositories/planning.repo";
import { profilRepository } from "../repositories/profil.repo";
import { propositionRepository } from "../repositories/proposition.repo";
import { seanceRepository } from "../repositories/seance.repo";
import { stockRepository } from "../repositories/stock.repo";
import { ecrireExercicesPerso, ecrireProgrammePerso } from "./programmes.service";

// Écritures de l'import du carnet, toutes dans la transaction que `importer` ouvre : chaque fonction reçoit `tx`.
// Chaque insertion est `ON CONFLICT DO NOTHING` : ce qui est déjà dans HaltèrEgo gagne, rejouer n'ajoute rien.

export type Comptes = RapportImport["comptes"];
export type IssueReglage = (typeof ISSUE_REGLAGE)[keyof typeof ISSUE_REGLAGE];
export interface ReglagesAppliques {
  tourBras: IssueReglage;
  cible: IssueReglage;
}

const { LOT_INSERTION } = IMPORT_CARNET_ECRITURE;

// Une requête Postgres porte au plus 65 535 paramètres : les grandes collections partent par lots.
async function parLots<T>(lignes: readonly T[], ecrire: (lot: readonly T[]) => Promise<number>): Promise<number> {
  let crees = 0;
  for (let debut = 0; debut < lignes.length; debut += LOT_INSERTION) {
    crees += await ecrire(lignes.slice(debut, debut + LOT_INSERTION));
  }
  return crees;
}

// L'identifiant de journée du modèle d'import (`id`) s'écrit `jourId` dans le document rangé en base.
function documentProgramme({ programme }: Conversion) {
  return { ...programme, jours: programme.jours.map(({ id, ...jour }) => ({ jourId: id, ...jour })) };
}

export async function ecrireEntrainement(tx: DB, accountId: string, c: Conversion): Promise<Partial<Comptes>> {
  const exercices = await ecrireExercicesPerso(accountId, c.exercicesPerso, tx);
  const programmeCree = await ecrireProgrammePerso(accountId, documentProgramme(c), tx);
  const planning = await planningRepository.ajouterJours(c.planning.map((l) => ({ accountId, ...l })), tx);
  const seances = await parLots(c.seances.map((l) => ({ accountId, ...l })), (lot) => seanceRepository.ajouterSeances(lot, tx));
  const series = await parLots(c.series.map((l) => ({ accountId, ...l })), (lot) => seanceRepository.ajouterSeries(lot, tx));
  return { journees: programmeCree ? c.programme.jours.length : 0, exercicesPerso: exercices.crees, planning, seances, series };
}

export async function ecrireNutritionEtProposees(tx: DB, accountId: string, c: Conversion): Promise<Partial<Comptes>> {
  const repas = await parLots(c.repas.map((l) => ({ accountId, ...l })), (lot) => journalRepository.ajouterLignes(lot, tx));
  const stock = await parLots(c.stock.map((l) => ({ accountId, ...l })), (lot) => stockRepository.ajouterProduits(lot, tx));
  const pesees = await parLots(c.pesees.map((l) => ({ accountId, ...l })), (lot) => journalRepository.ajouterPesees(lot, tx));
  const proposees = await parLots(c.seancesAProposer.map((l) => ({ accountId, ...l })), (lot) => propositionRepository.ajouterPropositions(lot, tx));
  return { repas, stock, pesees, seancesAProposer: proposees };
}

async function appliquerTourBras(tx: DB, accountId: string, profil: ProfilRecord, c: Conversion): Promise<IssueReglage> {
  const { tourBrasCm } = c.reglages;
  if (tourBrasCm === null) return ISSUE_REGLAGE.ABSENT;
  if (profil.tourBrasCm !== null) return ISSUE_REGLAGE.DEJA_RENSEIGNE;
  const valide = tourBrasSchema.safeParse({ tourBrasCm });
  if (!valide.success) return ISSUE_REGLAGE.HORS_BORNES;
  await profilRepository.reglerTourBras(accountId, valide.data.tourBrasCm, tx);
  return ISSUE_REGLAGE.APPLIQUE;
}

// La cible du carnet ne remplace celle du profil que si l'utilisateur l'a demandé.
async function appliquerCible(tx: DB, accountId: string, c: Conversion, reprendre: boolean): Promise<IssueReglage> {
  const cible = c.reglages.cibleCarnet;
  if (cible === null) return ISSUE_REGLAGE.ABSENT;
  if (!reprendre) return ISSUE_REGLAGE.NON_DEMANDE;
  const valide = cibleManuelleSchema.safeParse({
    kcalManuelle: cible.kcal,
    proteinesManuellesG: cible.proteinesG,
    bonusSeanceKcal: cible.bonusKcal,
  });
  if (!valide.success) return ISSUE_REGLAGE.HORS_BORNES;
  await profilRepository.reglerCible(accountId, valide.data, tx);
  return ISSUE_REGLAGE.APPLIQUE;
}

export async function ecrireReglages(tx: DB, accountId: string, profil: ProfilRecord, c: Conversion, reprendreCible: boolean): Promise<ReglagesAppliques> {
  return {
    tourBras: await appliquerTourBras(tx, accountId, profil, c),
    cible: await appliquerCible(tx, accountId, c, reprendreCible),
  };
}
