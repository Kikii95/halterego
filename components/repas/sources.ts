import type { SourceAliment } from "@/lib/foods";

// D'où vient chaque aliment, dit partout où il s'affiche (Licence Ouverte de Ciqual, ODbL d'Open Food Facts).
export const NOM_SOURCE: Record<SourceAliment, string> = { ciqual: "Ciqual", off: "Open Food Facts", perso: "Ton aliment", libre: "Repas libre" };

export const MENTION_SOURCES =
  "Aliments : Anses. 2025. Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte) · Open Food Facts, base collaborative (ODbL), valeurs non vérifiées";
