import { JOURNAL } from "@/core/constants";
import donnees from "./donnees/ciqual-2025.json";
import { classer, indexer, type Indexe } from "./recherche";
import type { Aliment } from "./types";

// Table Ciqual 2025 de l'Anses, 3 322 aliments génériques (riz, poulet, œufs...), valeurs pour 100 g.
// Générée par scripts/import-ciqual.py. Licence Ouverte : la source est affichée partout où l'aliment l'est.
export const SOURCE_CIQUAL = donnees.source;

const nombre = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function versAliment(ligne: readonly unknown[]): Aliment | null {
  const [code, nom, groupe, kcal, proteines, glucides, lipides] = ligne;
  if (!nombre(code) || typeof nom !== "string" || !nombre(groupe)) return null;
  if (!nombre(kcal) || !nombre(proteines) || !nombre(glucides) || !nombre(lipides)) return null;
  return { source: "ciqual", ref: String(code), nom, detail: donnees.groupes[groupe] ?? null, portionG: null, kcal, proteines, glucides, lipides };
}

const ALIMENTS: Aliment[] = donnees.aliments.map(versAliment).filter((a): a is Aliment => a != null);
const PAR_CODE = new Map(ALIMENTS.map((a) => [a.ref, a]));
const INDEX: Indexe<Aliment>[] = ALIMENTS.map((a) => indexer(a, a.nom));

export function alimentCiqual(code: string): Aliment | null {
  return PAR_CODE.get(code) ?? null;
}

export function rechercherCiqual(requete: string, limite: number = JOURNAL.RECHERCHE_RESULTATS_MAX): Aliment[] {
  return classer(INDEX, requete, limite);
}

export const NB_ALIMENTS_CIQUAL = ALIMENTS.length;
