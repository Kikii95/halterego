// Recherche plein texte tolérante, sans accents ni casse : « oeuf » trouve « Œuf », « poulet bla » trouve
// « Poulet, blanc, cuit ». Chaque mot tapé doit commencer un mot du nom (ou y figurer en dernier recours).

const POIDS = { PREMIER_MOT: 3, DEBUT_DE_MOT: 1, MOT_EXACT: 1, DANS_UN_MOT: 0.5, LONGUEUR: 0.05, TETE: 2 } as const;

export function normaliser(texte: string): string {
  return texte
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function mots(texte: string): string[] {
  const n = normaliser(texte);
  return n ? n.split(" ") : [];
}

function scoreMot(motsNom: readonly string[], terme: string): number | null {
  const i = motsNom.findIndex((m) => m.startsWith(terme));
  if (i >= 0) return (i === 0 ? POIDS.PREMIER_MOT : POIDS.DEBUT_DE_MOT) + (motsNom[i] === terme ? POIDS.MOT_EXACT : 0);
  return motsNom.some((m) => m.includes(terme)) ? POIDS.DANS_UN_MOT : null;
}

// Null = pas de correspondance. Plus haut = meilleur ; à score égal, le nom le plus court (le plus générique) gagne.
export function score(motsNom: readonly string[], termes: readonly string[]): number | null {
  if (termes.length === 0) return null;
  let total = 0;
  for (const t of termes) {
    const s = scoreMot(motsNom, t);
    if (s == null) return null;
    total += s;
  }
  return total - motsNom.length * POIDS.LONGUEUR;
}

// Ciqual nomme l'aliment de base avant la première virgule (« Poulet, viande crue ») : taper exactement cette
// tête le fait passer avant les plats qui la contiennent (« Poulet basquaise »).
export interface Indexe<T> {
  valeur: T;
  mots: readonly string[];
  tete: string;
  bonus: number;
}

export function indexer<T>(valeur: T, nom: string, bonus = 0): Indexe<T> {
  return { valeur, mots: mots(nom), tete: normaliser(nom.split(",")[0] ?? ""), bonus };
}

export function classer<T>(index: readonly Indexe<T>[], requete: string, limite: number): T[] {
  const termes = mots(requete);
  const tete = termes.join(" ");
  const trouves: { valeur: T; score: number }[] = [];
  for (const e of index) {
    const s = score(e.mots, termes);
    if (s != null) trouves.push({ valeur: e.valeur, score: s + e.bonus + (e.tete === tete ? POIDS.TETE : 0) });
  }
  return trouves.sort((a, b) => b.score - a.score).slice(0, limite).map((t) => t.valeur);
}
