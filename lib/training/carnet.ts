import { TIME } from "@/core/constants";
import { deroulerEtape, etapesDeSeance, reposApresSerie, type EtapeSeance } from "./etapes";
import type { ExercicePlan } from "./plan";

// Le carnet de séance, en machine à états pure : ce que le téléphone sait pendant la séance, réseau ou pas.
// Les écritures vers le serveur partent à part (file hors ligne) ; ce module ne fait que tenir l'état.
// On avance par étapes : un exercice seul, ou un superset A puis B tenu ensemble (calculs.js:61 du carnet).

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
  // Le plan de la journée, une entrée par créneau ; `variantes` = les positions où le poste pris a fait passer à la variante.
  exercices: readonly ExercicePlan[];
  variantes: readonly number[];
  series: readonly SerieCarnet[];
  // Rang de l'étape affichée (un exercice, ou un superset).
  courant: number;
  edition: string | null;
  repos: Repos | null;
  terminee: boolean;
}

export type ActionCarnet =
  | { type: "commencer"; seanceId: string; debutA: string }
  | { type: "lieu"; exercices: readonly ExercicePlan[] }
  | { type: "valider"; serie: SerieCarnet; maintenant: number }
  | { type: "corriger"; id: string | null }
  | { type: "supprimer"; id: string }
  | { type: "aller"; index: number }
  | { type: "variante"; position: number }
  | { type: "ajouterExercice"; exercice: ExercicePlan }
  | { type: "allongerRepos"; secondes: number }
  | { type: "finRepos" }
  | { type: "fusionner"; series: readonly SerieCarnet[]; retirees: readonly string[] }
  | { type: "terminer" };

// Un exercice dont des séries ont été notées sous l'identifiant de sa variante est à la variante.
function variantesDesSeries(exercices: readonly ExercicePlan[], series: readonly SerieCarnet[]): number[] {
  return exercices.flatMap((e) =>
    e.variante && series.some((s) => s.position === e.position && s.exerciceId === e.variante?.exerciceId) ? [e.position] : [],
  );
}

export function etatInitial(
  exercices: readonly ExercicePlan[],
  reprise?: Partial<Omit<EtatCarnet, "exercices" | "variantes">>,
): EtatCarnet {
  const base: EtatCarnet = {
    seanceId: null,
    debutA: null,
    exercices,
    variantes: variantesDesSeries(exercices, reprise?.series ?? []),
    series: [],
    courant: 0,
    edition: null,
    repos: null,
    terminee: false,
    ...reprise,
  };
  return { ...base, courant: reprise?.series?.length ? premierIncomplet(base, 0) : 0 };
}

// Les exercices tels qu'on les fait : la variante à la place de l'exercice du programme quand le poste est pris.
export function exercicesEffectifs(etat: Pick<EtatCarnet, "exercices" | "variantes">): ExercicePlan[] {
  return etat.exercices.map((e) => (e.variante && etat.variantes.includes(e.position) ? e.variante : e));
}

// Les positions d'une séance relue peuvent avoir des trous (exercice en plus dont toutes les séries ont été retirées) :
// on cherche par position, jamais par rang dans la liste.
export function exerciceA<T extends { position: number }>(exercices: readonly T[], position: number): T | undefined {
  return exercices.find((e) => e.position === position);
}

export function etapesDe(etat: Pick<EtatCarnet, "exercices" | "variantes">): EtapeSeance[] {
  return etapesDeSeance(exercicesEffectifs(etat));
}

export function seriesDe(etat: Pick<EtatCarnet, "series">, position: number): SerieCarnet[] {
  return etat.series.filter((s) => s.position === position).sort((a, b) => a.numero - b.numero);
}

export function exerciceComplet(etat: EtatCarnet, position: number): boolean {
  const ex = exerciceA(exercicesEffectifs(etat), position);
  return !!ex && seriesDe(etat, position).length >= ex.series;
}

function etapeComplete(etat: EtatCarnet, etape: EtapeSeance): boolean {
  return etape.exercices.every((e) => exerciceComplet(etat, e.exercice.position));
}

export function seanceComplete(etat: EtatCarnet): boolean {
  return etat.exercices.every((e) => exerciceComplet(etat, e.position));
}

// La première étape inachevée à partir de `depuis` (en boucle) ; reste sur place si tout est fait.
function premierIncomplet(etat: EtatCarnet, depuis: number): number {
  const etapes = etapesDe(etat);
  const n = etapes.length;
  for (let k = 0; k < n; k += 1) {
    const i = (depuis + k) % n;
    const etape = etapes[i];
    if (etape && !etapeComplete(etat, etape)) return i;
  }
  return Math.min(depuis, Math.max(0, n - 1));
}

export interface ProchaineSerie {
  exercice: ExercicePlan;
  position: number;
  numero: number;
  chargeKg: number;
  reps: number;
}

// La série à faire maintenant, préremplie : charge de la série précédente du même exercice, sinon charge proposée.
// Dans un superset on alterne A1, B1, A2, B2… ; étape finie : une série de plus sur son premier exercice.
export function serieAFaire(etat: EtatCarnet): ProchaineSerie | null {
  const etape = etapesDe(etat)[etat.courant];
  if (!etape) return null;
  const suite = deroulerEtape(etape);
  const due = suite.find((s) => seriesDe(etat, s.position).length < s.rang) ?? suite[0];
  // Un exercice ajouté hors programme n'a aucune série prévue : la prochaine est une série de plus.
  const position = due?.position ?? etape.exercices[0]?.exercice.position;
  const ex = etape.exercices.find((e) => e.exercice.position === position)?.exercice;
  if (position === undefined || !ex) return null;
  const faites = seriesDe(etat, position);
  return {
    exercice: ex,
    position,
    numero: faites.length + 1,
    chargeKg: faites.at(-1)?.chargeKg ?? ex.proposition.chargeKg ?? 0,
    reps: ex.proposition.repsCible,
  };
}

// La série notée : une nouvelle (identifiant tiré par l'appelant) à la suite de l'exercice, ou la série corrigée.
export function serieNotee(
  etat: EtatCarnet,
  prochaine: ProchaineSerie,
  saisie: { id: string; chargeKg: number; reps: number; faiteA: string },
): SerieCarnet {
  const corrigee = etat.series.find((s) => s.id === etat.edition);
  if (corrigee) return { ...corrigee, chargeKg: saisie.chargeKg, reps: saisie.reps };
  const { id, chargeKg, reps, faiteA } = saisie;
  return { id, exerciceId: prochaine.exercice.exerciceId, position: prochaine.position, numero: prochaine.numero, chargeKg, reps, faiteA };
}

function valider(etat: EtatCarnet, serie: SerieCarnet, maintenant: number): EtatCarnet {
  const existe = etat.series.some((s) => s.id === serie.id);
  const series = existe ? etat.series.map((s) => (s.id === serie.id ? serie : s)) : [...etat.series, serie];
  const suite = { ...etat, series, edition: null };
  if (existe) return suite;
  const etapes = etapesDe(suite);
  const rang = etapes.findIndex((e) => e.exercices.some((x) => x.exercice.position === serie.position));
  const etape = etapes[rang];
  const ex = exerciceA(exercicesEffectifs(suite), serie.position);
  // Une série au-delà des séries prévues reste sur son exercice : on n'enchaîne pas sur la suite.
  const enPlus = serie.numero > (ex?.series ?? 0);
  const courant = etape && !enPlus && etapeComplete(suite, etape) ? premierIncomplet(suite, rang + 1) : Math.max(0, rang);
  const reposS = ex ? reposApresSerie(ex, seriesDe(suite, serie.position).length) : 0;
  const repos = seanceComplete(suite) || reposS <= 0 ? null : { finA: maintenant + reposS * TIME.MS_PER_SECOND, totalS: reposS };
  return { ...suite, courant, repos };
}

// Un exercice ajouté hors programme prend la place suivante, et son étape s'affiche aussitôt.
function ajouterExercice(etat: EtatCarnet, exercice: ExercicePlan): EtatCarnet {
  const exercices = [...etat.exercices, exercice];
  return { ...etat, exercices, courant: etapesDe({ exercices, variantes: etat.variantes }).length - 1, edition: null };
}

// Seule la dernière série d'un exercice se supprime : les numéros restent continus.
function supprimer(etat: EtatCarnet, id: string): EtatCarnet {
  const cible = etat.series.find((s) => s.id === id);
  if (!cible || seriesDe(etat, cible.position).at(-1)?.id !== id) return etat;
  return { ...etat, series: etat.series.filter((s) => s.id !== id), edition: null };
}

// Le poste est pris : la variante prend la place de l'exercice, ou le rend. Plus de bascule dès qu'une série est notée
// (les séries d'une même place porteraient deux exercices).
function basculerVariante(etat: EtatCarnet, position: number): EtatCarnet {
  const ex = exerciceA(etat.exercices, position);
  if (!ex?.variante || seriesDe(etat, position).length > 0) return etat;
  const variantes = etat.variantes.includes(position) ? etat.variantes.filter((p) => p !== position) : [...etat.variantes, position];
  return { ...etat, variantes, edition: null };
}

// Les séries en attente d'envoi (file hors ligne) priment sur la copie du serveur : elles sont plus récentes.
export function fusionnerSeries(serveur: readonly SerieCarnet[], locales: readonly SerieCarnet[]): SerieCarnet[] {
  const parId = new Map(serveur.map((s) => [s.id, s]));
  for (const s of locales) parId.set(s.id, s);
  return [...parId.values()];
}

function fusionner(etat: EtatCarnet, locales: readonly SerieCarnet[], retirees: readonly string[]): EtatCarnet {
  const series = fusionnerSeries(etat.series, locales).filter((s) => !retirees.includes(s.id));
  const variantes = [...new Set([...etat.variantes, ...variantesDesSeries(etat.exercices, series)])];
  const suite = { ...etat, series, variantes };
  return { ...suite, courant: premierIncomplet(suite, 0) };
}

export function carnet(etat: EtatCarnet, action: ActionCarnet): EtatCarnet {
  switch (action.type) {
    case "commencer":
      return { ...etat, seanceId: action.seanceId, debutA: action.debutA };
    case "lieu":
      return etat.seanceId ? etat : { ...etat, exercices: action.exercices, variantes: [], courant: 0, edition: null };
    case "valider":
      return valider(etat, action.serie, action.maintenant);
    case "corriger":
      return { ...etat, edition: action.id };
    case "supprimer":
      return supprimer(etat, action.id);
    case "aller":
      return { ...etat, courant: Math.max(0, Math.min(action.index, etapesDe(etat).length - 1)), edition: null };
    case "variante":
      return basculerVariante(etat, action.position);
    case "ajouterExercice":
      return ajouterExercice(etat, action.exercice);
    case "allongerRepos":
      return etat.repos
        ? { ...etat, repos: { finA: etat.repos.finA + action.secondes * TIME.MS_PER_SECOND, totalS: etat.repos.totalS + action.secondes } }
        : etat;
    case "finRepos":
      return { ...etat, repos: null };
    case "fusionner":
      return fusionner(etat, action.series, action.retirees);
    case "terminer":
      return { ...etat, repos: null, edition: null, terminee: true };
  }
}
