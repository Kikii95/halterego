import { PLANNING, TIME } from "@/core/constants";
import { decalerJour, dernierJourSemaine, jourDeLaSemaine } from "@/lib/nutrition";

// Bande de la semaine (ADR-0005 point 2) : les sept jours du lundi au dimanche, chacun avec son état.
// Même règle que le carnet (calculs.js:153-169) : une séance terminée = faite ; une séance commencée un jour passé
// compte comme faite, aujourd'hui elle est en cours ; sans séance, un jour prévu passé est manqué, sinon prévu.

export type EtatJour = "faite" | "en-cours" | "manquee" | "prevue" | "repos";

export interface SeanceDuJour {
  id: string;
  terminee: boolean;
}

// Jour de semaine (1 = lundi … 7 = dimanche) → identifiant de la journée de programme prévue. Absent = repos.
export type PlanningSemaine = ReadonlyMap<number, string>;

export interface JourDeLaSemaine {
  jour: string;
  jourSemaine: number;
  prevu: string | null;
  seances: readonly SeanceDuJour[];
  etat: EtatJour;
  estAujourdHui: boolean;
}

// 1 = lundi … 7 = dimanche (la numérotation de `planning_jour`).
export function numeroJourSemaine(jour: string): number {
  return jourDeLaSemaine(jour) || PLANNING.DIMANCHE;
}

export function etatDuJour(jour: string, aujourdHui: string, seances: readonly SeanceDuJour[], prevu: string | null): EtatJour {
  if (seances.some((s) => s.terminee)) return "faite";
  if (seances.length > 0) return jour === aujourdHui ? "en-cours" : "faite";
  if (!prevu) return "repos";
  return jour < aujourdHui ? "manquee" : "prevue";
}

export function semaine(
  aujourdHui: string,
  seancesParJour: ReadonlyMap<string, readonly SeanceDuJour[]>,
  planning: PlanningSemaine,
): JourDeLaSemaine[] {
  const lundi = dernierJourSemaine(aujourdHui, PLANNING.LUNDI);
  return Array.from({ length: TIME.DAYS_PER_WEEK }, (_, i) => {
    const jour = decalerJour(lundi, i);
    const jourSemaine = numeroJourSemaine(jour);
    const prevu = planning.get(jourSemaine) ?? null;
    const seances = seancesParJour.get(jour) ?? [];
    return { jour, jourSemaine, prevu, seances, etat: etatDuJour(jour, aujourdHui, seances, prevu), estAujourdHui: jour === aujourdHui };
  });
}
