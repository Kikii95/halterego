// Géométrie du plan de charge (unités du viewBox SVG, pas des pixels d'écran).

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
