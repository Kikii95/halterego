// Géométrie des dessins signature (unités du viewBox SVG, pas des pixels d'écran). Source : design/outils/dessins.py.

export const SEGMENTS = {
  a: "M8,6 L14,0 L46,0 L52,6 L46,12 L14,12 Z",
  b: "M54,8 L60,14 L60,44 L54,50 L48,44 L48,14 Z",
  c: "M54,54 L60,60 L60,90 L54,96 L48,90 L48,60 Z",
  d: "M8,98 L14,92 L46,92 L52,98 L46,104 L14,104 Z",
  e: "M6,54 L12,60 L12,90 L6,96 L0,90 L0,60 Z",
  f: "M6,8 L12,14 L12,44 L6,50 L0,44 L0,14 Z",
  g: "M8,52 L14,46 L46,46 L52,52 L46,58 L14,58 Z",
} as const;

export type Segment = keyof typeof SEGMENTS;

export const CHIFFRES: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

// Hauteur et épaisseur de profil de chaque disque, proportionnelles aux disques IPF.
export const PROFIL_DISQUE: Record<number, { h: number; l: number }> = {
  25: { h: 230, l: 27 },
  20: { h: 230, l: 23 },
  15: { h: 204, l: 21 },
  10: { h: 166, l: 19 },
  5: { h: 116, l: 16 },
  2.5: { h: 96, l: 12 },
  1.25: { h: 80, l: 9 },
};

export const BARRE = {
  LARGEUR: 600,
  HAUTEUR: 260,
  AXE: 130,
  BUTEE_GAUCHE: 136,
  BUTEE_DROITE: 464,
  JEU: 2,
} as const;

export interface DisquePlace {
  kg: number;
  x: number;
  y: number;
  l: number;
  h: number;
}

// Place les disques depuis la butée vers l'extérieur du manchon, du plus lourd au plus léger.
export function placerDisques(parCote: number[], cote: "gauche" | "droite"): DisquePlace[] {
  const places: DisquePlace[] = [];
  let bord: number = cote === "gauche" ? BARRE.BUTEE_GAUCHE : BARRE.BUTEE_DROITE;
  for (const kg of parCote) {
    const profil = PROFIL_DISQUE[kg];
    if (!profil) continue;
    const x = cote === "gauche" ? bord - profil.l : bord;
    places.push({ kg, x, y: BARRE.AXE - profil.h / 2, l: profil.l, h: profil.h });
    bord = cote === "gauche" ? x - BARRE.JEU : x + profil.l + BARRE.JEU;
  }
  return places;
}
