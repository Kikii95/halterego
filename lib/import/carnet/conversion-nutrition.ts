import { IMPORT_CARNET_CONVERSION, REPAS_LIBRE, STOCK } from "@/core/constants";
import { APP } from "@/core/constants";
import { minutesLocales, repasDeLHeure } from "@/lib/foods/repas";
import type { Repas } from "@/lib/foods/types";
import { instantParis } from "./temps";
import type { PeseeLigne, PeseeLue, ProduitLigne, ProduitLu, RepasLigne, RepasLu } from "./types";
import { cleCarnet, uuidDepuis } from "./uuid";

// Repas, stock et pesées → lignes prêtes à écrire (ADR-0005 § 4, § 5, § 8). Un repas du carnet est un repas libre :
// kcal et protéines seuls, glucides et lipides absents (jamais inventés).

const { CRENEAUX_REPAS, REPAS_DEFAUT, HEURE_SEANCE_DEFAUT } = IMPORT_CARNET_CONVERSION;

const creneauxConnus: Readonly<Record<string, Repas>> = CRENEAUX_REPAS;

export interface RepasConvertis {
  repas: RepasLigne[];
  // Repas dont le créneau n'était pas lisible : celui de l'heure de `ts` (ou le défaut) a été proposé.
  creneauxDeduits: number;
}

function creneauDe(m: RepasLu): { repas: Repas; deduit: boolean } {
  const connu = m.slot ? creneauxConnus[m.slot] : undefined;
  if (connu) return { repas: connu, deduit: false };
  if (m.ts === null) return { repas: REPAS_DEFAUT, deduit: true };
  return {
    repas: repasDeLHeure(minutesLocales(APP.DEFAULT_TIMEZONE, new Date(m.ts))),
    deduit: true,
  };
}

export function convertirRepas(repas: readonly RepasLu[], portee?: string): RepasConvertis {
  let creneauxDeduits = 0;
  const lignes = repas.map((m): RepasLigne => {
    const creneau = creneauDe(m);
    if (creneau.deduit) creneauxDeduits += 1;
    return {
      id: uuidDepuis(cleCarnet("meals", m.id, portee)),
      jour: m.date,
      repas: creneau.repas,
      source: REPAS_LIBRE.SOURCE,
      ref: REPAS_LIBRE.REF,
      nom: m.nom,
      quantiteG: REPAS_LIBRE.QUANTITE_CONVENTION_G,
      kcal: m.kcal,
      proteines: m.proteines,
      glucides: null,
      lipides: null,
      createdAt: m.ts === null ? instantParis(m.date, HEURE_SEANCE_DEFAUT) : new Date(m.ts),
    };
  });
  return { repas: lignes, creneauxDeduits };
}

export interface StockConverti {
  produits: ProduitLigne[];
  // Produits sans kcal ou sans protéines au carnet : écrits à 0, le dire dans le rapport.
  sansValeurs: number;
}

export function convertirStock(produits: readonly ProduitLu[], portee?: string): StockConverti {
  let sansValeurs = 0;
  const lignes = produits.map((p): ProduitLigne => {
    if (p.kcal === null || p.proteines === null) sansValeurs += 1;
    return {
      id: uuidDepuis(cleCarnet("stock", p.id, portee)),
      nom: p.nom.slice(0, STOCK.NOM_MAX),
      quantite: p.quantite,
      categorie: p.categorie ?? STOCK.CATEGORIE_DEFAUT,
      kcal: p.kcal ?? 0,
      proteines: p.proteines ?? 0,
      unite: p.unite,
    };
  });
  return { produits: lignes, sansValeurs };
}

export const convertirPesees = (pesees: readonly PeseeLue[]): PeseeLigne[] =>
  pesees.map((p) => ({ jour: p.date, poidsKg: p.kg }));
