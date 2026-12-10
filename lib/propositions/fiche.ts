import { PROPOSITIONS } from "@/core/constants";

// Séances à proposer (ADR-0005 § 7) : port de design/carnet-muscu/src/js/calculs-seances.js:37-66.
// Tout est facultatif sauf `titre` et `blocs` ; dans un exercice, seul `n` est sûr. Rien ne lève : l'illisible est écarté et compté.

const LOCALE = "fr";
const PREFIXE_ECHAUFFEMENT = /^echauffement/;
const SERIES_ANNONCEES = /^(\d+)\s*[×x]/;
const CHAMPS_EXERCICE = ["series", "repos", "travaille", "geste", "q"] as const;
const CHAMPS_FICHE = ["pour", "duree", "chapeau", "note"] as const;

export type ChampExercice = (typeof CHAMPS_EXERCICE)[number];
export type ChampFiche = (typeof CHAMPS_FICHE)[number];

export type ExerciceFiche = { n: string; numero?: number } & { [C in ChampExercice]?: string };
export interface BlocFiche {
  nom: string | null;
  echauffement: boolean;
  ex: ExerciceFiche[];
}
export interface QuestionFiche {
  q: string | null;
  r: string | null;
}
export type Fiche = {
  id: string;
  titre: string;
  blocs: BlocFiche[];
  questions: QuestionFiche[];
  regles: string[];
  eviter: string[];
  creeA: string;
  ecartes: number;
} & { [C in ChampFiche]?: string };

export interface LectureFiches {
  fiches: Fiche[];
  ecartees: number;
}

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === "object" && v !== null && !Array.isArray(v);
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function texteOuNull(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function sansAccents(t: unknown): string {
  return String(t ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase(LOCALE);
}

export function estEchauffement(nomBloc: unknown): boolean {
  return PREFIXE_ECHAUFFEMENT.test(sansAccents(nomBloc));
}

export function lienGeste(q: unknown): string | null {
  const t = texteOuNull(q);
  return t ? PROPOSITIONS.RECHERCHE_VIDEO + encodeURIComponent(t) : null;
}

function exerciceLisible(e: unknown): ExerciceFiche | null {
  if (!estObjet(e)) return null;
  const n = texteOuNull(e.n);
  if (!n) return null;
  const x: ExerciceFiche = { n };
  for (const c of CHAMPS_EXERCICE) {
    const v = texteOuNull(e[c]);
    if (v) x[c] = v;
  }
  return x;
}

function dateLisible(v: unknown): string {
  const date = v instanceof Date || typeof v === "number" ? new Date(v) : null;
  if (date) return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  return texteOuNull(v) ?? "";
}

function blocsLisibles(bruts: unknown[]): { blocs: BlocFiche[]; ecartes: number } {
  let numero = 0;
  let ecartes = 0;
  const blocs: BlocFiche[] = [];
  for (const b of bruts) {
    if (!estObjet(b)) {
      ecartes += 1;
      continue;
    }
    const echauffement = estEchauffement(b.nom);
    const exBruts = liste(b.ex);
    const lus = exBruts.map(exerciceLisible).filter((x): x is ExerciceFiche => x !== null);
    ecartes += exBruts.length - lus.length;
    const ex = lus.map((x) => (echauffement ? x : { ...x, numero: ++numero }));
    const nom = texteOuNull(b.nom);
    if (ex.length || nom) blocs.push({ nom, echauffement, ex });
  }
  return { blocs, ecartes };
}

function textes(v: unknown): string[] {
  return liste(v)
    .map(texteOuNull)
    .filter((t): t is string => t !== null);
}

function questionsLisibles(v: unknown): QuestionFiche[] {
  return liste(v)
    .map((x) => ({ q: estObjet(x) ? texteOuNull(x.q) : null, r: estObjet(x) ? texteOuNull(x.r) : null }))
    .filter((x) => x.q || x.r);
}

// `doc` : contenu jsonb de la ligne, complété par l'id et la date de création de la ligne (ADR-0005 § 7).
// Rend null (fiche écartée) sans titre lisible ou sans liste de blocs.
export function lireFiche(doc: unknown): Fiche | null {
  if (!estObjet(doc)) return null;
  const titre = texteOuNull(doc.titre);
  if (!titre || !Array.isArray(doc.blocs)) return null;
  const { blocs, ecartes } = blocsLisibles(doc.blocs);
  const fiche: Fiche = {
    id: texteOuNull(doc.id) ?? "",
    titre,
    blocs,
    questions: questionsLisibles(doc.questions),
    regles: textes(doc.regles),
    eviter: textes(doc.eviter),
    creeA: dateLisible(doc.creeA),
    ecartes,
  };
  for (const c of CHAMPS_FICHE) {
    const v = texteOuNull(doc[c]);
    if (v) fiche[c] = v;
  }
  return fiche;
}

// La plus récente d'abord (date de création), puis par titre ; les entrées illisibles sont écartées et comptées.
export function lireFiches(docs: unknown): LectureFiches {
  const bruts = liste(docs);
  const fiches = bruts.map(lireFiche).filter((f): f is Fiche => f !== null);
  fiches.sort((a, b) => (a.creeA === b.creeA ? a.titre.localeCompare(b.titre, LOCALE) : a.creeA < b.creeA ? 1 : -1));
  return { fiches, ecartees: bruts.length - fiches.length };
}

export function filtrerFiches(fiches: readonly Fiche[], recherche: string): Fiche[] {
  const r = sansAccents(recherche).trim();
  return r ? fiches.filter((f) => sansAccents(`${f.titre} ${f.pour ?? ""}`).includes(r)) : [...fiches];
}

// Exercices (hors échauffement) et séries annoncées « N × … ».
export function comptes(f: Fiche): { exercices: number; series: number } {
  const ex = f.blocs.flatMap((b) => (b.echauffement ? [] : b.ex));
  const series = ex.reduce((total, x) => total + Number(SERIES_ANNONCEES.exec(x.series ?? "")?.[1] ?? 0), 0);
  return { exercices: ex.length, series };
}

export function liensGestes(f: Fiche): string[] {
  return f.blocs.flatMap((b) => b.ex.map((x) => lienGeste(x.q))).filter((l): l is string => l !== null);
}
