import { ENTRAINEMENT } from "@/core/constants";
import { jourDuLieu, meilleureE1rm, type HistoriqueExercice, type JourProgramme } from "@/lib/training";
import { seanceRepository } from "../repositories/seance.repo";
import { seancesDeLExercice } from "./entrainement-suivi.service";

// Ce que l'historique apprend à la planification : dernière séance, record et séances récentes de chaque exercice d'une journée.

// Les exercices d'une journée, variantes comprises : leur historique sert aussi à planifier la variante.
function exercicesDeLaJournee(jour: JourProgramme): string[] {
  const ids = jour.creneaux.flatMap((c) => (c.variante ? [c.exerciceId, c.variante.exerciceId] : [c.exerciceId]));
  return [...new Set(ids)];
}

// À la maison, la journée est lue dans sa version maison et seules les séances maison comptent.
// Par exercice : les séries de la dernière séance où il a été fait, et la meilleure e1RM de tout l'historique.
export async function historique(
  accountId: string,
  jour: JourProgramme,
  exclureSeanceId: string | null,
  maison = false,
): Promise<Map<string, HistoriqueExercice>> {
  const ids = exercicesDeLaJournee(jourDuLieu(jour, maison));
  const [recentes, pourRecords] = await Promise.all([
    seanceRepository.seriesPassees(accountId, ids, { exclureSeanceId, limite: ENTRAINEMENT.HISTORIQUE_SERIES_MAX, maison }),
    seanceRepository.seriesPourRecords(accountId, ids, { exclureSeanceId }),
  ]);
  const resultat = new Map<string, HistoriqueExercice>();
  for (const id of ids) {
    const derniereId = recentes.find((s) => s.exerciceId === id)?.seanceId;
    const derniere = recentes
      .filter((s) => s.exerciceId === id && s.seanceId === derniereId)
      .sort((a, b) => a.numero - b.numero);
    const record = meilleureE1rm(pourRecords.filter((s) => s.exerciceId === id));
    resultat.set(id, { derniereSeance: derniere, recordE1rm: record > 0 ? record : null, seances: seancesDeLExercice(recentes, id) });
  }
  return resultat;
}
