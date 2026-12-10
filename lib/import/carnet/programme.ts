import {
  IMPORT_CARNET,
  IMPORT_CARNET_CONVERSION,
  PLANNING,
  PROGRAMME_PERSO,
} from "@/core/constants";
import { lienGeste, sansAccents } from "@/lib/propositions/fiche";
import type { Creneau, JourProgramme, VarianteCreneau } from "@/lib/training/types";
import { resoudre } from "./correspondance";
import { ANCIENS_EXERCICES, PROGRAMMES_EMBARQUES } from "./embarques";
import type {
  AltCarnet,
  Ecarts,
  ExCarnet,
  ExercicePersoLigne,
  ProgrammeCarnet,
  ProgrammePersoLigne,
} from "./types";

// Programmes du carnet → un programme personnel `carnet-programme` (une journée par programme du carnet) et ses exercices
// personnels (ADR-0005 § 1 et § 8). Un créneau garde zone, repos, superset, consigne, geste, sous-titre et variante.

const { SERIES_CASE_COCHEE, REPS_CASE_COCHEE } = IMPORT_CARNET_CONVERSION;

const GROUPES_MUSCLES: Readonly<Record<string, readonly string[]>> = {
  pecs: ["pectoraux"],
  dos: ["dos"],
  epaules: ["epaules"],
  biceps: ["biceps"],
  triceps: ["triceps"],
  "avant-bras": ["avant-bras"],
  quadriceps: ["quadriceps"],
  "ischios / fessiers": ["ischios", "fessiers"],
  mollets: ["mollets"],
  abdos: ["abdominaux"],
};

export interface InfoExercice {
  id: string;
  nom: string;
  groupe: string | null;
  unite: "s" | null;
  caseACocher: boolean;
}

export interface ProgrammeTraduit {
  programme: ProgrammePersoLigne;
  // Pour chaque journée, la position du créneau de chaque exercice (base et variante), comme `serie.position`.
  positions: ReadonlyMap<string, ReadonlyMap<string, number>>;
  // Identifiants du carnet cités par le programme, bases et variantes.
  idsCites: ReadonlySet<string>;
}

function varianteDe(alt: AltCarnet | undefined): VarianteCreneau | null {
  if (!alt) return null;
  return {
    exerciceId: resoudre(alt.id).exerciceId,
    ...(alt.lo !== undefined && { repsMin: Math.round(alt.lo) }),
    ...(alt.hi !== undefined && { repsMax: Math.round(alt.hi) }),
    ...(alt.kg !== undefined && { chargeDepartKg: alt.kg }),
    ...(alt.tip !== undefined && { consigne: alt.tip }),
    ...(alt.q !== undefined && { geste: lienGeste(alt.q) }),
  };
}

function creneauDe(e: ExCarnet, zone: string | null): Creneau | null {
  const series = e.chk ? SERIES_CASE_COCHEE : e.s;
  const repsMin = e.chk ? REPS_CASE_COCHEE : e.lo;
  const repsMax = e.chk ? REPS_CASE_COCHEE : e.hi;
  if (series === undefined || repsMin === undefined || repsMax === undefined) return null;
  if (series < 1 || repsMax < repsMin) return null;
  return {
    exerciceId: resoudre(e.id).exerciceId,
    series: Math.round(series),
    repsMin: Math.round(repsMin),
    repsMax: Math.round(repsMax),
    reposS: e.rest ?? null,
    chargeDepartKg: e.kg ?? null,
    superset: e.ss ?? null,
    zone,
    consigne: e.tip ?? null,
    geste: lienGeste(e.q),
    sousTitre: e.sub ?? null,
    variante: varianteDe(e.alt),
  };
}

function traduireJour(
  p: ProgrammeCarnet,
  ecarts: Ecarts,
  ids: Set<string>,
): { jour: JourProgramme; positions: Map<string, number> } {
  const creneaux: Creneau[] = [];
  const positions = new Map<string, number>();
  let zone: string | null = null;
  for (const el of p.ex) {
    if ("z" in el) {
      zone = el.z;
      continue;
    }
    const creneau = creneauDe(el, zone);
    if (!creneau) {
      ecarts.creneauxIllisibles += 1;
      continue;
    }
    const position = creneaux.length;
    creneaux.push(creneau);
    positions.set(creneau.exerciceId, position);
    ids.add(el.id);
    if (el.alt) {
      positions.set(resoudre(el.alt.id).exerciceId, position);
      ids.add(el.alt.id);
    }
  }
  return { jour: { id: p.cle, nom: p.name, creneaux }, positions };
}

// `sessions` du carnet (séances par semaine visées) si lisible, sinon le nombre de journées.
function seancesParSemaine(sessions: number | null, journees: number): number {
  const voulu = sessions === null ? journees : Math.round(sessions);
  return Math.min(Math.max(voulu, 1), PROGRAMME_PERSO.JOURS_MAX);
}

export function traduireProgramme(
  programmes: readonly ProgrammeCarnet[],
  sessions: number | null,
  ecarts: Ecarts,
): ProgrammeTraduit {
  const ids = new Set<string>();
  const positions = new Map<string, ReadonlyMap<string, number>>();
  const jours: JourProgramme[] = [];
  const dansLOrdre = [...programmes].sort(
    (a, b) => a.ordre - b.ordre || a.cle.localeCompare(b.cle),
  );
  for (const p of dansLOrdre) {
    const t = traduireJour(p, ecarts, ids);
    jours.push(t.jour);
    positions.set(p.cle, t.positions);
  }
  const programme: ProgrammePersoLigne = {
    id: IMPORT_CARNET.PROGRAMME_ID,
    nom: IMPORT_CARNET_CONVERSION.PROGRAMME_NOM,
    description: IMPORT_CARNET_CONVERSION.PROGRAMME_DESCRIPTION,
    seancesParSemaine: seancesParSemaine(sessions, jours.length),
    jours,
  };
  return { programme, positions, idsCites: ids };
}

const infoDe = (e: ExCarnet): InfoExercice => ({
  id: e.id,
  nom: e.n,
  groupe: e.g ?? null,
  unite: e.unit ?? null,
  caseACocher: e.chk === true,
});

// Tous les exercices que le carnet connaît, par identifiant : programmes importés, embarqués, variantes, anciens
// (l'historique des séances en cite). Le premier vu gagne, comme `catalogue()` du carnet (calculs.js:49-57).
export function universExercices(
  programmes: readonly ProgrammeCarnet[],
): Map<string, InfoExercice> {
  const univers = new Map<string, InfoExercice>();
  const ajouter = (e: ExCarnet) => {
    if (!univers.has(e.id)) univers.set(e.id, infoDe(e));
  };
  const tous = [...programmes, ...PROGRAMMES_EMBARQUES];
  const exercices = tous.flatMap((p) => p.ex.filter((el): el is ExCarnet => "id" in el));
  exercices.forEach(ajouter);
  for (const e of exercices) {
    if (e.alt && !univers.has(e.alt.id))
      univers.set(e.alt.id, { ...infoDe(e), id: e.alt.id, nom: e.alt.n ?? e.n });
  }
  ANCIENS_EXERCICES.forEach(ajouter);
  return univers;
}

export function exercicePerso(
  carnetId: string,
  info: InfoExercice | undefined,
): ExercicePersoLigne {
  const muscles = info?.groupe ? (GROUPES_MUSCLES[sansAccents(info.groupe)] ?? []) : [];
  return {
    id: resoudre(carnetId).exerciceId,
    nom: info?.nom ?? carnetId,
    primaires: [...muscles],
    secondaires: [],
    materiel: "autre",
    polyarticulaire: false,
    unite: info?.unite ?? "reps",
    aCocher: info?.caseACocher ?? false,
  };
}

// Le dimanche du carnet (0) devient 7 ; les autres jours gardent leur numéro (lundi 1 … samedi 6).
export const jourSemaineIso = (jourCarnet: number): number =>
  jourCarnet === IMPORT_CARNET_CONVERSION.DIMANCHE_CARNET ? PLANNING.DIMANCHE : jourCarnet;
