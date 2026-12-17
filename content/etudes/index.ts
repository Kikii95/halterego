import { SECTIONS_COMPLEMENTS } from "./sections-complements";
import { SECTIONS_NUTRITION_VOLUME } from "./sections-nutrition-volume";
import { SECTIONS_TECHNIQUE } from "./sections-technique";
import type { SectionEtudes } from "./types";

export const SECTIONS_ETUDES: readonly SectionEtudes[] = [
  ...SECTIONS_NUTRITION_VOLUME,
  ...SECTIONS_TECHNIQUE,
  ...SECTIONS_COMPLEMENTS,
];

export { SOURCES } from "./sources";
export * from "./dossier";
export type * from "./types";
export * from "./calculs";
