import { SUIVI_ECRAN } from "@/core/constants";
import { jourCourt } from "@/lib/nutrition";
import type { SemaineSuivi, ZoneVolume } from "@/lib/training";

// Échelles et libellés des écrans d'entraînement : tout ce qui se calcule sans afficher.

export interface Repere {
  min: number;
  max: number;
}

export interface EchelleSeries {
  plafond: number;
  // Début et fin de la bande du repère sur le rail, de 0 à 1.
  bande: { debut: number; fin: number };
}

// Un rail commun à tous les muscles de la vue : le plafond suit le haut du repère, ou le muscle le plus chargé s'il le dépasse.
export function echelleSeries(valeurs: readonly number[], repere: Repere): EchelleSeries {
  const plafond = Math.max(repere.max * SUIVI_ECRAN.ECHELLE_SERIES_FACTEUR, ...valeurs);
  return { plafond, bande: { debut: repere.min / plafond, fin: repere.max / plafond } };
}

export const partSur = (valeur: number, plafond: number): number => (plafond > 0 ? Math.min(1, Math.max(0, valeur / plafond)) : 0);

const LIBELLES_ZONE: Record<ZoneVolume, string> = {
  sous: "sous le repère",
  dans: "dans le repère",
  "au-dessus": "au-dessus du repère",
};
export const libelleZone = (zone: ZoneVolume): string => LIBELLES_ZONE[zone];

export const libelleRepere = (repere: Repere): string => `${repere.min} à ${repere.max} séries`;

export type EtatSemaine = "en cours" | "tenue" | "non tenue" | "sans planning";

// Une semaine est tenue quand elle compte au moins autant de séances que de jours prévus au planning actuel ; la semaine
// en cours n'est pas encore jugée (carnet, suivi-progression.js:69).
export function etatSemaine(semaine: Pick<SemaineSuivi, "seances" | "prevues">, courante: boolean): EtatSemaine {
  if (courante) return "en cours";
  if (semaine.prevues === 0) return "sans planning";
  return semaine.seances >= semaine.prevues ? "tenue" : "non tenue";
}

export function semainesTenues(semaines: readonly SemaineSuivi[]): { tenues: number; finies: number } {
  const finies = semaines.slice(1);
  return { tenues: finies.filter((s) => etatSemaine(s, false) === "tenue").length, finies: finies.length };
}

export const libelleSemaine = (lundi: string, courante: boolean): string => (courante ? "Cette semaine" : `Sem. du ${jourCourt(lundi)}`);

export const pluriel = (n: number, un: string, plusieurs: string): string => `${n} ${n > 1 ? plusieurs : un}`;

// Séances d'une semaine face aux jours prévus : « 3 sur 4 », ou « 3 » quand rien n'est prévu.
export const lectureSeances = (s: Pick<SemaineSuivi, "seances" | "prevues">): string =>
  s.prevues > 0 ? `${s.seances} sur ${s.prevues}` : `${s.seances}`;

export function semaineVide(semaines: readonly SemaineSuivi[]): boolean {
  return semaines.every((s) => s.seances === 0);
}

// Une case par séance prévue ou faite : pleine si la séance a eu lieu.
export function pointsDeSemaine(s: Pick<SemaineSuivi, "seances" | "prevues">): boolean[] {
  return Array.from({ length: Math.max(s.seances, s.prevues) }, (_, i) => i < s.seances);
}
