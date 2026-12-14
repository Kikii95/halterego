import { ETUDES_ECRAN } from "@/core/constants";
import type { SegmentTexte } from "./types";

// Les renvois « [3] » d'un paragraphe deviennent des liens vers la source numérotée ; le reste du texte ne bouge pas.

const RENVOI = /\[(\d{1,3})\]/g;
const { PREFIXE_ANCRE_SOURCE } = ETUDES_ECRAN;

export function ancreSource(numero: number): string {
  return `${PREFIXE_ANCRE_SOURCE}${numero}`;
}

export function decouperRenvois(texte: string): SegmentTexte[] {
  const segments: SegmentTexte[] = [];
  let debut = 0;
  for (const m of texte.matchAll(RENVOI)) {
    if (m.index > debut) segments.push({ type: "texte", texte: texte.slice(debut, m.index) });
    segments.push({ type: "renvoi", numero: Number(m[1]) });
    debut = m.index + m[0].length;
  }
  if (debut < texte.length) segments.push({ type: "texte", texte: texte.slice(debut) });
  return segments;
}

export function numerosCites(textes: readonly string[]): number[] {
  const numeros = textes.flatMap((t) => [...t.matchAll(RENVOI)].map((m) => Number(m[1])));
  return [...new Set(numeros)].sort((a, b) => a - b);
}
