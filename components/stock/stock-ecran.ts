import { lireDecimal } from "@/components/shared/lire-decimal";
import { STOCK, STOCK_ECRAN } from "@/core/constants";
import type { ProduitStockRecord } from "@/db/schema";
import { mots, normaliser } from "@/lib/foods";
import { ligneDepuisStock, nombre, type LigneRepasStock } from "@/lib/nutrition";
import type { GroupeStock } from "@/lib/server/services/stock.service";
import { ajoutProduitSchema } from "@/lib/validation/stock";

// Le stock à l'écran : la recherche sans accents, ce qu'on tape pour un produit (du texte, virgule acceptée),
// ce qu'on envoie, et comment une valeur se lit. Les valeurs sont pour 100 g, ou par unité quand le produit en a une.

export interface BrouillonProduit {
  nom: string;
  quantite: string;
  kcal: string;
  proteines: string;
  unite: string;
  categorie: string;
}

export type ProduitEnvoye = Omit<ReturnType<typeof ajoutProduitSchema.parse>, "id">;

export type VerificationProduit = { ok: true; saisie: ProduitEnvoye } | { ok: false; erreur: string };

export const BROUILLON_PRODUIT_VIDE: BrouillonProduit = { nom: "", quantite: "", kcal: "", proteines: "", unite: "", categorie: STOCK.CATEGORIE_DEFAUT };

const MANQUE = {
  kcal: "Indique les kcal du produit (0 s'il n'en a pas)",
  proteines: "Indique les protéines du produit (0 s'il n'y en a pas)",
} as const;

const dansLaListe = (categorie: string): boolean => STOCK.CATEGORIES.some((c) => c === categorie);

// Une catégorie venue d'un import n'est pas dans la liste : la saisie en demande une de la liste, le défaut la remplace.
export function brouillonDepuisProduit(p: ProduitStockRecord): BrouillonProduit {
  return {
    nom: p.nom,
    quantite: p.quantite,
    kcal: String(p.kcal),
    proteines: String(p.proteines),
    unite: p.unite ?? "",
    categorie: dansLaListe(p.categorie) ? p.categorie : STOCK.CATEGORIE_DEFAUT,
  };
}

export function verifierProduit(b: BrouillonProduit): VerificationProduit {
  const kcal = lireDecimal(b.kcal);
  const proteines = lireDecimal(b.proteines);
  if (kcal == null) return { ok: false, erreur: MANQUE.kcal };
  if (proteines == null) return { ok: false, erreur: MANQUE.proteines };
  const unite = b.unite.trim() === "" ? null : b.unite;
  const lu = ajoutProduitSchema.omit({ id: true }).safeParse({ nom: b.nom, quantite: b.quantite, categorie: b.categorie, kcal, proteines, unite });
  if (!lu.success) return { ok: false, erreur: lu.error.issues[0]?.message ?? "Produit invalide" };
  return { ok: true, saisie: lu.data };
}

// Ce que les kcal et les protéines du produit désignent : une unité qu'il porte, sinon 100 g.
export const baseDuProduit = (unite: string | null): string => (unite?.trim() ? unite.trim() : `${STOCK.BASE_G} ${STOCK.UNITE_MASSE}`);

export const libelleEnergie = (unite: string): string => (unite.trim() ? `kcal par ${unite.trim()}` : `kcal pour ${STOCK.BASE_G} ${STOCK.UNITE_MASSE}`);

export const libelleProteines = (unite: string): string => (unite.trim() ? `Protéines par ${unite.trim()}` : `Protéines pour ${STOCK.BASE_G} ${STOCK.UNITE_MASSE}`);

export function valeursProduit(p: Pick<ProduitStockRecord, "kcal" | "proteines" | "unite">): string {
  return `${nombre(p.kcal)} kcal · ${nombre(p.proteines, STOCK.DECIMALES_PROTEINES)} g de protéines / ${baseDuProduit(p.unite)}`;
}

export function comptage(n: number): string {
  if (n === 0) return "Stock vide";
  return `${n} produit${n > 1 ? "s" : ""}`;
}

export function nombreDeProduits(groupes: readonly GroupeStock[]): number {
  return groupes.reduce((n, g) => n + g.produits.length, 0);
}

// Chaque mot tapé doit se trouver dans le nom, sans accents ni casse (« oeuf » trouve « Œufs », « cafe » trouve « Café »).
// Les catégories gardent leur ordre, les produits sont rangés par nom ; une catégorie sans produit n'apparaît pas.
export function filtrerGroupes(groupes: readonly GroupeStock[], requete: string): GroupeStock[] {
  const termes = mots(requete);
  const correspond = (nom: string) => termes.every((t) => normaliser(nom).includes(t));
  return groupes
    .map((g) => ({ categorie: g.categorie, produits: g.produits.filter((p) => correspond(p.nom)).sort((a, b) => a.nom.localeCompare(b.nom, "fr")) }))
    .filter((g) => g.produits.length > 0);
}

export const quantiteProposee = (unite: string | null): string => String(unite?.trim() ? STOCK_ECRAN.QUANTITE_UNITE_DEFAUT : STOCK.BASE_G);

export const uniteDeQuantite = (unite: string | null): string => (unite?.trim() ? unite.trim() : STOCK.UNITE_MASSE);

// Ce que la quantité tapée apporte, calculé par le moteur du stock ; null tant que ce n'est pas un nombre positif.
export function apercuRepas(p: Pick<ProduitStockRecord, "nom" | "kcal" | "proteines" | "unite">, texte: string): LigneRepasStock | null {
  const quantite = lireDecimal(texte);
  return quantite == null ? null : ligneDepuisStock(p, quantite);
}

export const lectureApercu = (ligne: LigneRepasStock): string =>
  `${nombre(ligne.kcal)} kcal · ${nombre(ligne.proteinesG, STOCK.DECIMALES_PROTEINES)} g de protéines`;
