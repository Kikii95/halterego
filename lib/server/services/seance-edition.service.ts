import { jourDe, planJour, rangerEnPlus, type Exercice, type ExercicePlan } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { seanceRepository } from "../repositories/seance.repo";
import { semaineAllegeeJusquA } from "./entrainement-suivi.service";
import { jourCalendaire } from "@/lib/nutrition";
import { fuseauDuCompte } from "./fuseau";
import { catalogueDuCompte, programmeDuCompte } from "./programmes.service";
import { historique } from "./seance-historique.service";
import { nomSeance, versCarnet } from "./seance.service";

// Ce qu'il faut pour rattraper une séance passée : les exercices de sa journée de programme avec leurs séries prévues
// (même sans série faite), les séries faites, et ce qui est en plus (séries d'exercices ajoutés hors programme).

export interface EditionSeance {
  id: string;
  nom: string;
  debutA: string;
  notes: string | null;
  // Les exercices de la journée, puis ceux ajoutés hors programme ; ceux-ci commencent à `premierEnPlus`.
  exercices: ExercicePlan[];
  premierEnPlus: number;
  series: SerieCarnet[];
  // Le catalogue du compte (code et exercices personnels), pour ajouter un exercice.
  catalogue: Exercice[];
}

export async function getEditionSeance(accountId: string, seanceId: string): Promise<EditionSeance | null> {
  const s = await seanceRepository.findSeance(seanceId);
  if (!s || s.accountId !== accountId) return null;
  // Le nombre de séries prévues est celui du jour de la séance (semaine allégée comprise), pas d'aujourd'hui.
  const [series, prog, catalogue, allegee] = await Promise.all([
    seanceRepository.seriesDeSeance(s.id, accountId),
    programmeDuCompte(accountId, s.programmeId),
    catalogueDuCompte(accountId),
    fuseauDuCompte(accountId).then((fuseau) => semaineAllegeeJusquA(accountId, jourCalendaire(fuseau, s.debutA))),
  ]);
  const jour = prog ? jourDe(prog, s.jourId) : undefined;
  const prevus = jour ? planJour(jour, await historique(accountId, jour, s.id), { catalogue, semaineAllegee: allegee != null }) : [];
  const enPlus = rangerEnPlus(prevus.length, series.map(versCarnet), catalogue);
  return {
    id: s.id,
    nom: nomSeance(prog ?? undefined, s.jourId),
    debutA: s.debutA.toISOString(),
    notes: s.notes,
    exercices: [...prevus, ...enPlus.exercices],
    premierEnPlus: prevus.length,
    series: enPlus.series,
    catalogue: [...catalogue.values()],
  };
}
