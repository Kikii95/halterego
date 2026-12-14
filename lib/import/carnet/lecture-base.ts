import { IMPORT_CARNET_CONVERSION } from "@/core/constants";
import type { CollectionCarnet, Ecarts } from "./types";
import { COLLECTIONS_CARNET } from "./types";

const { LONGUEUR_DATE_ISO } = IMPORT_CARNET_CONVERSION;

// Briques de la lecture tolérante : rien ne lève, l'illisible est rendu null et compté par l'appelant.

export type Objet = Record<string, unknown>;

const JOUR_ISO = /^\d{4}-\d{2}-\d{2}$/;
const SEPARATEUR_ESPACES = /\s/g;

export const estObjet = (v: unknown): v is Objet =>
  typeof v === "object" && v !== null && !Array.isArray(v);
export const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function texteOuNull(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

// Port de nombreOuNull (calculs-nutrition.js:17-21) : un nombre, ou un texte « 1 234,5 ».
export function nombreOuNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n =
    typeof v === "number"
      ? v
      : Number(String(v).trim().replace(SEPARATEUR_ESPACES, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function positifOuNull(v: unknown): number | null {
  const n = nombreOuNull(v);
  return n !== null && n >= 0 ? n : null;
}

export function jourValide(j: unknown): j is string {
  if (typeof j !== "string" || !JOUR_ISO.test(j)) return false;
  const d = new Date(`${j}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, LONGUEUR_DATE_ISO) === j;
}

// Un identifiant du carnet : un texte non vide, ou un nombre.
export function identifiant(v: unknown): string | null {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return texteOuNull(v);
}

export function ecartsVides(): Ecarts {
  const collections = Object.fromEntries(COLLECTIONS_CARNET.map((c) => [c, 0])) as Record<
    CollectionCarnet,
    number
  >;
  return {
    collections,
    seriesNonValidees: 0,
    seriesIllisibles: 0,
    creneauxIllisibles: 0,
    variantesIllisibles: 0,
    planningInconnu: 0,
    blocsDeFicheEcartes: 0,
  };
}

// Garde la première occurrence de chaque identifiant ; les suivantes sont écartées par l'appelant.
export function sansDoublons<T extends { id: string }>(items: readonly T[]): T[] {
  const vus = new Set<string>();
  const gardes: T[] = [];
  for (const item of items) {
    if (vus.has(item.id)) continue;
    vus.add(item.id);
    gardes.push(item);
  }
  return gardes;
}
