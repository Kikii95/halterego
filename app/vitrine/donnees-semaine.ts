import { semaine, type JourDeLaSemaine, type SeanceDuJour } from "@/lib/training";
import type { LigneJournal } from "@/lib/foods";
import type { ReglageCible } from "@/lib/nutrition";
import type { GroupeStock } from "@/lib/server/services/stock.service";

// Données d'exemple de la bande de la semaine, du planning, du stock, du repas libre et de la cible réglée : pour les captures
// de la vitrine ; rien n'est écrit en base, aucune valeur réelle.

// Un mercredi fixe : la bande ne dépend pas du jour où l'on regarde.
export const AUJOURDHUI_SEMAINE = "2026-12-09";
export const PROGRAMME_SEMAINE = { id: "full-body-3", nom: "Full body 3 jours" };
export const JOURNEES_SEMAINE = [
  { id: "a", nom: "Full body A" },
  { id: "b", nom: "Full body B" },
  { id: "c", nom: "Full body C" },
];

const PLANNING = new Map<number, string>([[1, "a"], [3, "b"], [5, "c"], [6, "a"]]);
const faite: SeanceDuJour = { id: "s-faite", terminee: true };
const commencee: SeanceDuJour = { id: "s-cours", terminee: false };

export function bandeSemaine(): JourDeLaSemaine[] {
  return semaine(AUJOURDHUI_SEMAINE, new Map([["2026-12-07", [faite]], ["2026-12-09", [commencee]]]), PLANNING);
}

export const REGLAGE_CALCULE: ReglageCible = { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null };
export const REGLAGE_MANUEL: ReglageCible = { kcalManuelle: 2600, proteinesManuellesG: 150, bonusSeanceKcal: 250 };
export const CIBLE_CALCULEE_KCAL = 2740;

export const LIGNE_LIBRE: LigneJournal = {
  id: "libre-1",
  repas: "midi",
  source: "libre",
  ref: "libre",
  nom: "Plat du traiteur, midi",
  quantiteG: 100,
  pour100: { kcal: 780, proteines: 38, glucides: 62, lipides: 0 },
  inconnus: { glucides: false, lipides: true },
};

const DATE_FIXE = new Date("2026-12-01T10:00:00Z");
const produit = (id: string, nom: string, quantite: string, categorie: string, kcal: number, proteines: number, unite: string | null) => ({
  id,
  accountId: "demo",
  nom,
  quantite,
  categorie,
  kcal,
  proteines,
  unite,
  createdAt: DATE_FIXE,
  updatedAt: DATE_FIXE,
});

export const STOCK_EXEMPLE: GroupeStock[] = [
  {
    categorie: "Protéines",
    produits: [
      produit("p1", "Blanc de poulet", "1 kg", "Protéines", 110, 23, null),
      produit("p2", "Œufs", "12", "Protéines", 72, 6.3, "œuf"),
      produit("p3", "Thon au naturel en boîte de conserve, égoutté, sans huile ni sel ajouté (grande boîte familiale)", "3 boîtes", "Protéines", 116, 26, null),
    ],
  },
  { categorie: "Féculents", produits: [produit("f1", "Riz basmati", "2 kg", "Féculents", 350, 8, null), produit("f2", "Flocons d'avoine", "500 g", "Féculents", 372, 13, null)] },
  { categorie: "Produits laitiers", produits: [produit("l1", "Skyr nature", "4 pots", "Produits laitiers", 63, 11, "pot")] },
];
