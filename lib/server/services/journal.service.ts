import { JOURNAL, REPAS_LIBRE } from "@/core/constants";
import { jourCalendaire, type CibleDuJour } from "@/lib/nutrition";
import {
  REPAS,
  apportsLigne,
  decalerJour,
  minutesLocales,
  parRepas,
  repasDeLHeure,
  somme,
  totalJour,
  type Aliment,
  type LigneJournal,
  type Nutriments,
  type Repas,
} from "@/lib/foods";
import { bilanRepository } from "../repositories/bilan.repo";
import { journalRepository } from "../repositories/journal.repo";
import { fuseauDuCompte } from "./fuseau";
import { profilRepository } from "../repositories/profil.repo";
import { alimentDeFavori, alimentDeLigne, cleAliment, ligneJournal, macrosPartielles } from "./aliment-conversions";
import { cibleDuJourDuCompte } from "./cibles.service";

// Lecture du journal : la journée demandée, ce qu'il en reste, et tout ce qui rend la saisie rapide
// (récents avec leur dernière quantité, favoris, repas d'hier à recopier).

export interface AlimentRecent extends Aliment {
  derniereQuantiteG: number;
}

export interface ApercuHier {
  nb: number;
  kcal: number;
}

export interface Journee {
  jour: string;
  aujourdHui: string;
  precedent: string | null;
  suivant: string | null;
  lignes: LigneJournal[];
  total: Nutriments;
  // Vrai quand une ligne (repas libre) ne donne pas ses glucides ou ses lipides : ces deux totaux sont alors des minimums.
  macrosPartielles: boolean;
  cibles: CibleDuJour | null;
  recents: AlimentRecent[];
  favoris: Aliment[];
  hier: Record<Repas, ApercuHier>;
  repasPropose: Repas;
}

// Jour demandé ramené dans la fenêtre autorisée : ni demain, ni plus d'un mois en arrière.
export function jourDansLaFenetre(demande: string | undefined, aujourdHui: string): string {
  const plusAncien = decalerJour(aujourdHui, -JOURNAL.JOURS_PASSES_MAX);
  if (!demande || !/^\d{4}-\d{2}-\d{2}$/.test(demande) || demande > aujourdHui) return aujourdHui;
  return demande < plusAncien ? plusAncien : demande;
}

function recentsDe(lignes: readonly Parameters<typeof alimentDeLigne>[0][]): AlimentRecent[] {
  const vus = new Set<string>();
  const recents: AlimentRecent[] = [];
  for (const l of lignes) {
    if (l.source === REPAS_LIBRE.SOURCE) continue;
    const cle = cleAliment(l);
    if (vus.has(cle)) continue;
    vus.add(cle);
    recents.push({ ...alimentDeLigne(l), derniereQuantiteG: l.quantiteG });
    if (recents.length >= JOURNAL.RECENTS_MAX) break;
  }
  return recents;
}

function apercuHier(lignes: readonly LigneJournal[]): Record<Repas, ApercuHier> {
  const groupes = parRepas(lignes);
  return Object.fromEntries(
    REPAS.map((r) => [r, { nb: groupes[r].length, kcal: Math.round(somme(groupes[r].map(apportsLigne)).kcal) }]),
  ) as Record<Repas, ApercuHier>;
}

export async function getJournee(accountId: string, jourDemande?: string, maintenant: Date = new Date()): Promise<Journee> {
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone, maintenant);
  const jour = jourDansLaFenetre(jourDemande, aujourdHui);
  const [lignes, lignesHier, dernieres, favoris, profil, bilan] = await Promise.all([
    journalRepository.lignesDuJour(accountId, jour),
    journalRepository.lignesDuJour(accountId, decalerJour(jour, -1)),
    journalRepository.dernieresLignes(accountId),
    journalRepository.listerFavoris(accountId),
    profilRepository.findByAccount(accountId),
    bilanRepository.bilanEnVigueur(accountId, jour),
  ]);
  const duJour = lignes.map(ligneJournal);
  const plusAncien = decalerJour(aujourdHui, -JOURNAL.JOURS_PASSES_MAX);
  return {
    jour,
    aujourdHui,
    precedent: jour > plusAncien ? decalerJour(jour, -1) : null,
    suivant: jour < aujourdHui ? decalerJour(jour, 1) : null,
    lignes: duJour,
    total: totalJour(duJour),
    macrosPartielles: macrosPartielles(lignes),
    cibles: profil ? await cibleDuJourDuCompte(accountId, jour, { profil, bilan, timezone, aujourdHui }) : null,
    recents: recentsDe(dernieres),
    favoris: favoris.map(alimentDeFavori),
    hier: apercuHier(lignesHier.map(ligneJournal)),
    repasPropose: repasDeLHeure(minutesLocales(timezone, maintenant)),
  };
}

export interface ResumeDuJour {
  jour: string;
  total: Nutriments;
  macrosPartielles: boolean;
  nbLignes: number;
  peseeKg: number | null;
}

// Pour l'écran Aujourd'hui : ce qui a été mangé et la pesée du matin.
export async function getResumeDuJour(accountId: string, maintenant: Date = new Date()): Promise<ResumeDuJour> {
  const jour = jourCalendaire(await fuseauDuCompte(accountId), maintenant);
  const [lignes, pesee] = await Promise.all([journalRepository.lignesDuJour(accountId, jour), journalRepository.peseeDuJour(accountId, jour)]);
  const duJour = lignes.map(ligneJournal);
  return { jour, total: totalJour(duJour), macrosPartielles: macrosPartielles(lignes), nbLignes: duJour.length, peseeKg: pesee?.poidsKg ?? null };
}
