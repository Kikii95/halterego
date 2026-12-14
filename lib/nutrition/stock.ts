import { STOCK } from "@/core/constants";
import type { LigneRepasStock, ProduitStock } from "./types";

// Produit du stock → ligne de repas libre (ADR-0005 § 5 ; carnet, calculs-nutrition.js:85-90 et :158-163).
// Sans unité, les valeurs sont pour 100 g et la quantité est en grammes ; avec une unité, elles sont par unité.
// Glucides et lipides restent absents (null) : le stock ne les connaît pas, on ne les invente pas.

const { BASE_G, UNITE_MASSE, DECIMALES_PROTEINES } = STOCK;

function arrondi(n: number, decimales: number): number {
  const facteur = 10 ** decimales;
  return Math.round(n * facteur) / facteur;
}

function quantiteTexte(q: number): string {
  return String(q).replace(".", ",");
}

// Rend null si la quantité n'est pas un nombre strictement positif.
export function ligneDepuisStock(produit: ProduitStock, quantite: number): LigneRepasStock | null {
  if (!Number.isFinite(quantite) || quantite <= 0) return null;
  const facteur = produit.unite ? quantite : quantite / BASE_G;
  return {
    nom: `${produit.nom} · ${quantiteTexte(quantite)} ${produit.unite ?? UNITE_MASSE}`,
    kcal: Math.round(produit.kcal * facteur),
    proteinesG: arrondi(produit.proteines * facteur, DECIMALES_PROTEINES),
    glucidesG: null,
    lipidesG: null,
  };
}
