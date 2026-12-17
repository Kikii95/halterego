import { ENTRAINEMENT, TIME } from "@/core/constants";
import type { SerieRecord } from "@/db/schema";
import { decalerJour, dernierJourSemaine, jourCalendaire } from "@/lib/nutrition";
import { detecterPlateau, exercice, uniteDe, type Plateau } from "@/lib/training";
import { bilanRepository } from "../repositories/bilan.repo";
import { seanceRepository } from "../repositories/seance.repo";
import { catalogueDuCompte, programmeDuCompte } from "./programmes.service";

// Le suivi de l'entraînement pour le bilan : plateaux par exercice, semaine allégée en cours, semaines sans.

// Les séances d'un exercice, de la plus ancienne à la plus récente, depuis des séries triées du plus récent au plus ancien.
export function seancesDeLExercice(recentes: readonly SerieRecord[], exerciceId: string): SerieRecord[][] {
  const parSeance = new Map<string, SerieRecord[]>();
  for (const s of recentes) {
    if (s.exerciceId !== exerciceId) continue;
    parSeance.set(s.seanceId, [...(parSeance.get(s.seanceId) ?? []), s]);
  }
  return [...parSeance.values()].reverse();
}

// Dernier jour de la semaine allégée en cours, ou null.
export async function semaineAllegeeJusquA(accountId: string, jour: string): Promise<string | null> {
  const b = await bilanRepository.dernierAllegement(accountId);
  if (!b) return null;
  const fin = decalerJour(b.jour, ENTRAINEMENT.SEMAINE_ALLEGEE_JOURS - 1);
  return jour >= b.jour && jour <= fin ? fin : null;
}

export interface PlateauExercice extends Plateau {
  exerciceId: string;
  nom: string;
}

// Plateaux du programme actif, de la salle seulement (jamais de plateau à la maison), sur le catalogue du compte : une case à cocher et un exercice en secondes n'en ont jamais.
export async function plateauxDuProgramme(accountId: string): Promise<PlateauExercice[]> {
  const actif = await seanceRepository.findProgramme(accountId);
  const prog = actif ? await programmeDuCompte(accountId, actif.programmeId) : null;
  if (!prog) return [];
  const catalogue = await catalogueDuCompte(accountId);
  const cites = prog.jours.flatMap((j) => j.creneaux.flatMap((c) => (c.variante ? [c.exerciceId, c.variante.exerciceId] : [c.exerciceId])));
  const ids = [...new Set(cites)].filter((id) => {
    const ex = exercice(id, catalogue);
    return ex && !ex.aCocher && uniteDe(ex) === "reps";
  });
  const recentes = await seanceRepository.seriesPassees(accountId, ids, { exclureSeanceId: null, limite: ENTRAINEMENT.HISTORIQUE_SERIES_MAX, maison: false });
  return ids
    .map((id) => ({ exerciceId: id, nom: exercice(id, catalogue)?.nom ?? id, ...detecterPlateau(seancesDeLExercice(recentes, id)) }))
    .filter((p) => p.enPlateau);
}

// Semaines (du lundi au dimanche) avec au moins une séance depuis la dernière semaine allégée.
export async function semainesSansAllegement(accountId: string, timezone: string, maintenant: Date): Promise<number> {
  const b = await bilanRepository.dernierAllegement(accountId);
  const maxJours = ENTRAINEMENT.SEMAINE_ALLEGEE_MAX_SEMAINES * 2 * TIME.DAYS_PER_WEEK;
  const depuis = b ? new Date(`${b.jour}T00:00:00Z`) : new Date(maintenant.getTime() - maxJours * TIME.HOURS_PER_DAY * TIME.MS_PER_MINUTE * TIME.MINUTES_PER_HOUR);
  const debuts = await seanceRepository.debutsDepuis(accountId, depuis);
  const finAllegement = b ? decalerJour(b.jour, ENTRAINEMENT.SEMAINE_ALLEGEE_JOURS - 1) : "";
  const semaines = new Set(
    debuts
      .map((d) => jourCalendaire(timezone, d))
      .filter((j) => j > finAllegement)
      .map((j) => dernierJourSemaine(decalerJour(j, TIME.DAYS_PER_WEEK - 1), 0)),
  );
  return semaines.size;
}
