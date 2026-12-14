import type { AlimentOffRecord, AlimentPersoRecord, FavoriRecord, LigneRepasRecord } from "@/db/schema";
import type { Aliment, LigneJournal, SourceAliment } from "@/lib/foods";

// Les enregistrements DB → les types du moteur (lib/foods). Une seule clé d'identité : source + ref.

export const cleAliment = (a: { source: SourceAliment; ref: string }): string => `${a.source}:${a.ref}`;

const nutriments = (r: { kcal: number; proteines: number; glucides: number | null; lipides: number | null }) => ({
  kcal: r.kcal,
  proteines: r.proteines,
  glucides: r.glucides ?? 0,
  lipides: r.lipides ?? 0,
});

// Un repas libre peut ignorer ses glucides ou ses lipides (null) : additionnés comme 0, ils donnent un minimum, pas un total ; un seul inconnu marque les deux totaux.
export function macrosPartielles(lignes: readonly Pick<LigneRepasRecord, "glucides" | "lipides">[]): boolean {
  return lignes.some((l) => l.glucides === null || l.lipides === null);
}

export function alimentDePerso(r: AlimentPersoRecord): Aliment {
  return { source: "perso", ref: r.id, nom: r.nom, detail: "Ton aliment", portionG: r.portionG, ...nutriments(r) };
}

export function alimentDeOff(r: AlimentOffRecord): Aliment {
  return { source: "off", ref: r.code, nom: r.nom, detail: r.marque, portionG: r.portionG, ...nutriments(r) };
}

export function alimentDeFavori(r: FavoriRecord): Aliment {
  return { source: r.source, ref: r.ref, nom: r.nom, detail: r.detail, portionG: r.portionG, ...nutriments(r) };
}

export function alimentDeLigne(r: LigneRepasRecord): Aliment {
  return { source: r.source, ref: r.ref, nom: r.nom, detail: null, portionG: null, ...nutriments(r) };
}

export function ligneJournal(r: LigneRepasRecord): LigneJournal {
  const base = { id: r.id, repas: r.repas, source: r.source, ref: r.ref, nom: r.nom, quantiteG: r.quantiteG, pour100: nutriments(r) };
  return r.glucides === null || r.lipides === null ? { ...base, inconnus: { glucides: r.glucides === null, lipides: r.lipides === null } } : base;
}
