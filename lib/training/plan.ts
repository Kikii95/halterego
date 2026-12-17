import { ENTRAINEMENT, MATERIEL, TIME } from "@/core/constants";
import { CATALOGUE_DU_CODE, exerciceRequis, uniteDe } from "./catalogue";
import { detecterPlateau, seanceAllegee, seriesSemaineAllegee } from "./plateau";
import { proposer } from "./progression";
import type {
  CatalogueExercices,
  Creneau,
  Exercice,
  JourProgramme,
  Programme,
  Proposition,
  SerieNotee,
  Unite,
} from "./types";

// De la journée de programme à la séance à faire : charge proposée, repos, pas de charge, par exercice.

export interface ExercicePlan {
  exerciceId: string;
  nom: string;
  position: number;
  series: number;
  repsMin: number;
  repsMax: number;
  reposS: number;
  incrementKg: number;
  materiel: Exercice["materiel"];
  unite: Unite;
  aCocher: boolean;
  superset: "A" | "B" | null;
  zone: string | null;
  consigne: string | null;
  geste: string | null;
  sousTitre: string | null;
  proposition: Proposition;
  recordE1rm: number | null;
  // L'exercice à faire si le poste est pris, planifié comme un exercice à part entière.
  variante: ExercicePlan | null;
}

export function incrementKg(ex: Exercice): number {
  if (ex.materiel === "machine" && !ex.polyarticulaire) return ENTRAINEMENT.INCREMENT_MACHINE_ISOLATION_KG;
  return ENTRAINEMENT.INCREMENT_KG[ex.materiel];
}

// Charge de départ réglée sur le créneau, sinon barre vide ; ailleurs la charge est à choisir (lest nul au poids du corps).
export function chargeDepart(ex: Exercice, reglee?: number | null): number | null {
  if (reglee !== undefined) return reglee;
  if (ex.materiel === "barre") return MATERIEL.BARRE_KG;
  return ex.materiel === "poids-du-corps" ? 0 : null;
}

// Repos : 2 à 3 min sur les polyarticulaires, plus de croissance qu'à 1 min (Schoenfeld 2016,
// J Strength Cond Res 30:1805) ; 90 s sur l'isolation. Un repos réglé sur le créneau (0 compris) prime ;
// une case à cocher et l'exercice A d'un superset (enchaîné sur B) n'en ont pas.
export function reposS(ex: Exercice, creneau: Creneau): number {
  if (ex.aCocher || creneau.superset === "A") return 0;
  if (creneau.reposS != null) return creneau.reposS;
  if (!ex.polyarticulaire) return ENTRAINEMENT.REPOS_S.ISOLATION;
  return creneau.repsMin <= ENTRAINEMENT.REPS_LOURDES_MAX ? ENTRAINEMENT.REPOS_S.LOURD : ENTRAINEMENT.REPOS_S.POLYARTICULAIRE;
}

export interface HistoriqueExercice {
  derniereSeance: readonly SerieNotee[];
  recordE1rm: number | null;
  // Les séances récentes de l'exercice, de la plus ancienne à la plus récente (détection de plateau).
  seances?: readonly (readonly SerieNotee[])[];
}

const PROPOSITION_A_COCHER: Proposition = {
  chargeKg: null,
  repsCible: 1,
  motif: "maintien",
  etapes: [{ nom: "À cocher", formule: "ni charge ni répétitions à noter", resultat: "fait ou pas fait" }],
};

// Semaine allégée : moitié des séries, mêmes charges. Sinon, un plateau donne une séance allégée sur l'exercice.
// Une case à cocher n'a pas de proposition ; une durée n'a ni plateau ni montée de charge.
// À la maison : jamais de plateau, et pas de montée de charge sur un poids du corps sans lest.
function propositionDuJour(creneau: Creneau, ex: Exercice, passe: HistoriqueExercice | undefined, options: Required<OptionsPlan>): Proposition {
  if (ex.aCocher) return PROPOSITION_A_COCHER;
  const pas = incrementKg(ex);
  const unite = uniteDe(ex);
  const sansLest = options.maison && ex.materiel === "poids-du-corps";
  const normale = proposer(creneau, passe?.derniereSeance ?? [], pas, chargeDepart(ex, creneau.chargeDepartKg), { unite, sansLest });
  if (options.semaineAllegee || options.maison || unite === "s" || normale.motif === "monte" || !passe?.seances) return normale;
  const plateau = detecterPlateau(passe.seances);
  return plateau.enPlateau ? seanceAllegee(creneau, plateau, pas) : normale;
}

// La variante hérite des séries et de la fourchette du créneau ; sa charge de départ est celle de son exercice.
function creneauDeVariante(creneau: Creneau): Creneau | null {
  const v = creneau.variante;
  if (!v) return null;
  const effectif: Creneau = {
    ...creneau,
    exerciceId: v.exerciceId,
    repsMin: v.repsMin ?? creneau.repsMin,
    repsMax: v.repsMax ?? creneau.repsMax,
    consigne: v.consigne ?? null,
    geste: v.geste ?? null,
    variante: null,
  };
  delete effectif.chargeDepartKg;
  if (v.chargeDepartKg !== undefined) effectif.chargeDepartKg = v.chargeDepartKg;
  return effectif;
}

export interface OptionsPlan {
  catalogue?: CatalogueExercices;
  semaineAllegee?: boolean;
  // Journée lue dans sa version maison : `jour.creneaux` est déjà la liste maison (voir `jourDuLieu`).
  maison?: boolean;
}

function exercicePlan(
  creneau: Creneau,
  position: number,
  historique: ReadonlyMap<string, HistoriqueExercice>,
  options: Required<OptionsPlan>,
): ExercicePlan {
  const ex = exerciceRequis(creneau.exerciceId, options.catalogue);
  const passe = historique.get(ex.id);
  const sansRecord = ex.aCocher || uniteDe(ex) === "s";
  const variante = creneauDeVariante(creneau);
  const series = options.semaineAllegee ? seriesSemaineAllegee(creneau.series) : creneau.series;
  return {
    exerciceId: ex.id,
    nom: ex.nom,
    position,
    series: ex.aCocher ? 1 : series,
    repsMin: creneau.repsMin,
    repsMax: creneau.repsMax,
    reposS: reposS(ex, creneau),
    incrementKg: incrementKg(ex),
    materiel: ex.materiel,
    unite: uniteDe(ex),
    aCocher: ex.aCocher ?? false,
    superset: creneau.superset ?? null,
    zone: creneau.zone ?? null,
    consigne: creneau.consigne ?? null,
    geste: creneau.geste ?? null,
    sousTitre: creneau.sousTitre ?? null,
    proposition: propositionDuJour(creneau, ex, passe, options),
    recordE1rm: sansRecord ? null : (passe?.recordE1rm ?? null),
    variante: variante ? exercicePlan(variante, position, historique, options) : null,
  };
}

// Aucun exercice n'est écarté : un exercice absent du catalogue injecté lève une erreur typée (not_found).
export function planJour(
  jour: JourProgramme,
  historique: ReadonlyMap<string, HistoriqueExercice>,
  options: OptionsPlan = {},
): ExercicePlan[] {
  const complet = { catalogue: options.catalogue ?? CATALOGUE_DU_CODE, semaineAllegee: options.semaineAllegee ?? false, maison: options.maison ?? false };
  return jour.creneaux.map((creneau, position) => exercicePlan(creneau, position, historique, complet));
}

// Durée estimée : chaque série = effort + repos de l'exercice (le dernier repos de la séance ne compte pas).
export function dureeEstimeeMin(plan: readonly ExercicePlan[]): number {
  const secondes = plan.reduce((total, e) => total + e.series * (ENTRAINEMENT.SERIE_EFFORT_S + e.reposS), 0);
  const dernierRepos = plan.at(-1)?.reposS ?? 0;
  return Math.round(Math.max(0, secondes - dernierRepos) / TIME.SECONDS_PER_MINUTE);
}

// La rotation : la journée qui suit la dernière faite, en boucle ; la première si rien n'a été fait.
export function prochainJour(prog: Programme, dernierJourId: string | null): JourProgramme {
  const premier = prog.jours[0];
  if (!premier) throw new Error(`Programme ${prog.id} sans journée`);
  const i = prog.jours.findIndex((j) => j.id === dernierJourId);
  return i < 0 ? premier : (prog.jours[(i + 1) % prog.jours.length] ?? premier);
}
