import { TIME } from "@/core/constants";
import type { ExercicePlan } from "./plan";

// Le carnet de séance, en machine à états pure : ce que le téléphone sait pendant la séance, réseau ou pas.
// Les écritures vers le serveur partent à part (file hors ligne) ; ce module ne fait que tenir l'état.

export interface SerieCarnet {
  id: string;
  exerciceId: string;
  position: number;
  numero: number;
  chargeKg: number;
  reps: number;
  faiteA: string;
}

export interface Repos {
  finA: number;
  totalS: number;
}

export interface EtatCarnet {
  seanceId: string | null;
  debutA: string | null;
  exercices: readonly ExercicePlan[];
  series: readonly SerieCarnet[];
  courant: number;
  edition: string | null;
  repos: Repos | null;
  terminee: boolean;
}

export type ActionCarnet =
  | { type: "commencer"; seanceId: string; debutA: string }
  | { type: "valider"; serie: SerieCarnet; maintenant: number }
  | { type: "corriger"; id: string | null }
  | { type: "supprimer"; id: string }
  | { type: "aller"; index: number }
  | { type: "allongerRepos"; secondes: number }
  | { type: "finRepos" }
  | { type: "fusionner"; series: readonly SerieCarnet[]; retirees: readonly string[] }
  | { type: "terminer" };

export function etatInitial(exercices: readonly ExercicePlan[], reprise?: Partial<EtatCarnet>): EtatCarnet {
  const base: EtatCarnet = {
    seanceId: null,
    debutA: null,
    exercices,
    series: [],
    courant: 0,
    edition: null,
    repos: null,
    terminee: false,
    ...reprise,
  };
  return { ...base, courant: reprise?.series?.length ? premierIncomplet(base, 0) : 0 };
}

export function seriesDe(etat: Pick<EtatCarnet, "series">, position: number): SerieCarnet[] {
  return etat.series.filter((s) => s.position === position).sort((a, b) => a.numero - b.numero);
}

export function exerciceComplet(etat: EtatCarnet, position: number): boolean {
  const ex = etat.exercices[position];
  return !!ex && seriesDe(etat, position).length >= ex.series;
}

export function seanceComplete(etat: EtatCarnet): boolean {
  return etat.exercices.every((_, i) => exerciceComplet(etat, i));
}

// Le premier exercice inachevé à partir de `depuis` (en boucle) ; reste sur place si tout est fait.
function premierIncomplet(etat: EtatCarnet, depuis: number): number {
  const n = etat.exercices.length;
  for (let k = 0; k < n; k += 1) {
    const i = (depuis + k) % n;
    if (!exerciceComplet(etat, i)) return i;
  }
  return Math.min(depuis, Math.max(0, n - 1));
}

// La série à faire maintenant, préremplie : charge de la série précédente, sinon charge proposée.
export function serieAFaire(etat: EtatCarnet): { numero: number; chargeKg: number; reps: number } | null {
  const ex = etat.exercices[etat.courant];
  if (!ex) return null;
  const faites = seriesDe(etat, etat.courant);
  const precedente = faites.at(-1);
  return {
    numero: faites.length + 1,
    chargeKg: precedente?.chargeKg ?? ex.proposition.chargeKg ?? 0,
    reps: ex.proposition.repsCible,
  };
}

function valider(etat: EtatCarnet, serie: SerieCarnet, maintenant: number): EtatCarnet {
  const existe = etat.series.some((s) => s.id === serie.id);
  const series = existe ? etat.series.map((s) => (s.id === serie.id ? serie : s)) : [...etat.series, serie];
  const suite = { ...etat, series, edition: null };
  if (existe) return suite;
  const fini = exerciceComplet(suite, serie.position);
  const courant = fini ? premierIncomplet(suite, serie.position + 1) : serie.position;
  const reposS = etat.exercices[serie.position]?.reposS ?? 0;
  const repos = seanceComplete(suite) ? null : { finA: maintenant + reposS * TIME.MS_PER_SECOND, totalS: reposS };
  return { ...suite, courant, repos };
}

// Seule la dernière série d'un exercice se supprime : les numéros restent continus.
function supprimer(etat: EtatCarnet, id: string): EtatCarnet {
  const cible = etat.series.find((s) => s.id === id);
  if (!cible || seriesDe(etat, cible.position).at(-1)?.id !== id) return etat;
  return { ...etat, series: etat.series.filter((s) => s.id !== id), edition: null };
}

// Les séries en attente d'envoi (file hors ligne) priment sur la copie du serveur : elles sont plus récentes.
export function fusionnerSeries(serveur: readonly SerieCarnet[], locales: readonly SerieCarnet[]): SerieCarnet[] {
  const parId = new Map(serveur.map((s) => [s.id, s]));
  for (const s of locales) parId.set(s.id, s);
  return [...parId.values()];
}

export function carnet(etat: EtatCarnet, action: ActionCarnet): EtatCarnet {
  switch (action.type) {
    case "commencer":
      return { ...etat, seanceId: action.seanceId, debutA: action.debutA };
    case "valider":
      return valider(etat, action.serie, action.maintenant);
    case "corriger":
      return { ...etat, edition: action.id };
    case "supprimer":
      return supprimer(etat, action.id);
    case "aller":
      return { ...etat, courant: Math.max(0, Math.min(action.index, etat.exercices.length - 1)), edition: null };
    case "allongerRepos":
      return etat.repos
        ? { ...etat, repos: { finA: etat.repos.finA + action.secondes * TIME.MS_PER_SECOND, totalS: etat.repos.totalS + action.secondes } }
        : etat;
    case "finRepos":
      return { ...etat, repos: null };
    case "fusionner": {
      const series = fusionnerSeries(etat.series, action.series).filter((s) => !action.retirees.includes(s.id));
      const suite = { ...etat, series };
      return { ...suite, courant: premierIncomplet(suite, 0) };
    }
    case "terminer":
      return { ...etat, repos: null, edition: null, terminee: true };
  }
}
