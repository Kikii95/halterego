import type { SeanceRecord, SerieRecord } from "@/db/schema";
import { decalerJour, jourCalendaire } from "@/lib/nutrition";
import type { Programme } from "@/lib/training";
import { seanceRepository } from "../repositories/seance.repo";

// Une séance déjà commencée un jour passé (même programme, même journée, même jour du compte) : au rechargement,
// l'écran la retrouve au lieu d'en recréer une. Terminée ou non, c'est la même séance de ce jour-là.

export interface SeanceDuJourPasse {
  seance: SeanceRecord;
  series: SerieRecord[];
}

interface Recherche {
  accountId: string;
  prog: Programme;
  date: string;
  jourId: string | undefined;
  timezone: string;
}

// Le jour du compte déborde d'un jour sur le jour UTC, avant comme après : la fenêtre est large, le filtre juge le jour exact.
const MARGE_FUSEAU_JOURS = 1;

export async function seanceDuJourPasse({ accountId, prog, date, jourId, timezone }: Recherche): Promise<SeanceDuJourPasse | null> {
  const depuis = new Date(`${decalerJour(date, -MARGE_FUSEAU_JOURS)}T00:00:00Z`);
  const avant = new Date(`${decalerJour(date, MARGE_FUSEAU_JOURS + 1)}T00:00:00Z`);
  const candidates = await seanceRepository.seancesDuProgrammeEntre(accountId, prog.id, depuis, avant);
  const journeeConnue = (id: string) => (jourId ? id === jourId : prog.jours.some((j) => j.id === id));
  const seance = candidates.find((s) => jourCalendaire(timezone, s.debutA) === date && journeeConnue(s.jourId));
  if (!seance) return null;
  return { seance, series: await seanceRepository.seriesDeSeance(seance.id, accountId) };
}
