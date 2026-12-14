import { NUTRITION } from "@/core/constants";
import { decalerJour, joursEntre } from "./jours";

// Repas des sept derniers jours et d'un mois civil. Mêmes définitions que le carnet (calculs-nutrition.js:119-129) :
// un jour est « noté » dès qu'il a une ligne, la moyenne ne porte que sur les jours notés, un jour sans saisie
// n'est pas un jour à zéro. Ajout : une ligne libre (glucides ou lipides inconnus) rend les macros du jour partielles.

// Une ligne du journal : valeurs pour 100 g figées à la saisie, comme en base.
export interface LigneSuivi {
  jour: string;
  quantiteG: number;
  kcal: number;
  proteines: number;
  glucides: number | null;
  lipides: number | null;
}

export interface JourRepas {
  jour: string;
  saisi: boolean;
  lignes: number;
  // null un jour sans saisie : jamais 0.
  kcal: number | null;
  proteinesG: number | null;
  // Une ligne libre au moins : glucides et lipides du jour seraient des minimums (kcal et protéines restent exacts).
  macrosPartielles: boolean;
}

export interface MoyenneRepas {
  kcal: number | null;
  proteinesG: number | null;
  joursSaisis: number;
  joursTotal: number;
  joursPartiels: number;
}

export interface SuiviRepas {
  jours: JourRepas[];
  moyenne: MoyenneRepas;
}

const part = (valeurPour100: number, quantiteG: number) => (valeurPour100 * quantiteG) / NUTRITION.POURCENT;

function resumerJour(jour: string, lignes: readonly LigneSuivi[]): JourRepas {
  if (lignes.length === 0) return { jour, saisi: false, lignes: 0, kcal: null, proteinesG: null, macrosPartielles: false };
  return {
    jour,
    saisi: true,
    lignes: lignes.length,
    kcal: lignes.reduce((t, l) => t + part(l.kcal, l.quantiteG), 0),
    proteinesG: lignes.reduce((t, l) => t + part(l.proteines, l.quantiteG), 0),
    macrosPartielles: lignes.some((l) => l.glucides === null || l.lipides === null),
  };
}

function moyenneDe(jours: readonly JourRepas[]): MoyenneRepas {
  const saisis = jours.filter((j) => j.saisi);
  const moy = (valeur: (j: JourRepas) => number | null) =>
    saisis.length === 0 ? null : saisis.reduce((t, j) => t + (valeur(j) ?? 0), 0) / saisis.length;
  return {
    kcal: moy((j) => j.kcal),
    proteinesG: moy((j) => j.proteinesG),
    joursSaisis: saisis.length,
    joursTotal: jours.length,
    joursPartiels: saisis.filter((j) => j.macrosPartielles).length,
  };
}

function suiviDesJours(lignes: readonly LigneSuivi[], jours: readonly string[]): SuiviRepas {
  const parJour = new Map<string, LigneSuivi[]>();
  for (const l of lignes) parJour.set(l.jour, [...(parJour.get(l.jour) ?? []), l]);
  const resumes = jours.map((jour) => resumerJour(jour, parJour.get(jour) ?? []));
  return { jours: resumes, moyenne: moyenneDe(resumes) };
}

// Les sept derniers jours, aujourd'hui compris, du plus ancien au plus récent.
export function suiviSeptJours(lignes: readonly LigneSuivi[], aujourdHui: string): SuiviRepas {
  return suiviDesJours(lignes, joursEntre(decalerJour(aujourdHui, 1 - NUTRITION.JOURS_PAR_SEMAINE), aujourdHui));
}

// Les jours d'un mois civil (« 2026-12 ») du 1er au dernier jour, ou jusqu'à aujourd'hui pour le mois en cours :
// un jour à venir n'est pas un jour sans saisie.
export function suiviMois(lignes: readonly LigneSuivi[], mois: string, aujourdHui: string): SuiviRepas {
  const jours: string[] = [];
  for (let jour = `${mois}-01`; jour.startsWith(mois) && jour <= aujourdHui; jour = decalerJour(jour, 1)) jours.push(jour);
  return suiviDesJours(lignes, jours);
}
