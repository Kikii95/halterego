import { IMPORT_CARNET, IMPORT_CARNET_CONVERSION } from "@/core/constants";
import { resoudre } from "./correspondance";
import { instantParis } from "./temps";
import type { LogLu, SeanceLigne, SerieLigne } from "./types";
import { cleCarnet, uuidDepuis } from "./uuid";

// Séances du carnet → lignes `seance` et `serie` (ADR-0005 § 8). Seules les séries validées sont reprises ; la variante
// faite se lit dans `serie.exerciceId` (le carnet range déjà les séries sous l'identifiant de la variante).

const { HEURE_SEANCE_DEFAUT, PAS_SERIE_S, MS_PAR_S } = IMPORT_CARNET_CONVERSION;

type PositionsJour = ReadonlyMap<string, number> | undefined;

interface SerieAPlacer {
  exerciceId: string;
  carnetId: string;
  position: number;
  index: number;
  kg: number;
  reps: number;
}

export interface SeancesConverties {
  seances: SeanceLigne[];
  series: SerieLigne[];
  // Identifiants du carnet cités par les séries (pour savoir quels exercices garder).
  idsCites: Set<string>;
}

// Rang du créneau de l'exercice dans la journée ; un exercice hors programme se range à la suite, dans l'ordre d'apparition.
function placer(log: LogLu, positions: PositionsJour): SerieAPlacer[] {
  const connues = positions ? [...positions.values()] : [];
  let suivante = connues.length > 0 ? Math.max(...connues) + 1 : 0;
  const horsProgramme = new Map<string, number>();
  const aPlacer: SerieAPlacer[] = [];
  for (const { exerciceId: carnetId, series } of log.sets) {
    const exerciceId = resoudre(carnetId).exerciceId;
    let position = positions?.get(exerciceId) ?? horsProgramme.get(exerciceId);
    if (position === undefined) {
      position = suivante++;
      horsProgramme.set(exerciceId, position);
    }
    for (const s of series)
      aPlacer.push({ exerciceId, carnetId, position, index: s.index, kg: s.kg, reps: s.reps });
  }
  return aPlacer.sort((a, b) => a.position - b.position || a.index - b.index);
}

// Les séries se répartissent entre le début et la fin de la séance ; sans fin, une toutes les deux minutes.
function horodatages(n: number, debut: number, fin: number | null): number[] {
  return Array.from({ length: n }, (_, i) => {
    if (fin === null) return debut + (i + 1) * PAS_SERIE_S * MS_PAR_S;
    return debut + Math.round(((i + 1) / (n + 1)) * (fin - debut));
  });
}

function convertirLog(
  log: LogLu,
  positions: PositionsJour,
  portee: string | undefined,
  sortie: SeancesConverties,
): void {
  const seanceId = uuidDepuis(cleCarnet("logs", log.id, portee));
  const debut = log.start ?? instantParis(log.date, HEURE_SEANCE_DEFAUT).getTime();
  sortie.seances.push({
    id: seanceId,
    programmeId: IMPORT_CARNET.PROGRAMME_ID,
    jourId: log.session,
    debutA: new Date(debut),
    finA: log.end === null ? null : new Date(log.end),
    notes: log.notes,
  });
  const aPlacer = placer(log, positions);
  const instants = horodatages(aPlacer.length, debut, log.end);
  const numeros = new Map<string, number>();
  aPlacer.forEach((s, i) => {
    const numero = (numeros.get(s.exerciceId) ?? 0) + 1;
    numeros.set(s.exerciceId, numero);
    sortie.idsCites.add(s.carnetId);
    sortie.series.push({
      id: uuidDepuis(cleCarnet("logs", `${log.id}:${s.carnetId}:${s.index}`, portee)),
      seanceId,
      exerciceId: s.exerciceId,
      position: s.position,
      numero,
      chargeKg: s.kg,
      reps: s.reps,
      faiteA: new Date(instants[i] ?? debut),
    });
  });
}

export function convertirSeances(
  logs: readonly LogLu[],
  positions: ReadonlyMap<string, ReadonlyMap<string, number>>,
  portee?: string,
): SeancesConverties {
  const sortie: SeancesConverties = { seances: [], series: [], idsCites: new Set() };
  for (const log of logs) convertirLog(log, positions.get(log.session), portee, sortie);
  return sortie;
}
