import { JOURNAL, OPEN_FOOD_FACTS } from "@/core/constants";
import type { Aliment } from "./types";

// Un produit d'Open Food Facts (base collaborative, ODbL) → un aliment du journal, ou null s'il manque
// l'énergie ou une macro. Les valeurs hors bornes physiques (plus de 100 g de sucre pour 100 g) sont écartées.
export const SOURCE_OFF = "Open Food Facts, base collaborative (ODbL)";

const DECIMALES = 10;

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === "object" && v !== null && !Array.isArray(v);

function nombreDe(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n * DECIMALES) / DECIMALES : null;
}

function energieKcal(n: Objet): number | null {
  const kcal = nombreDe(n["energy-kcal_100g"]);
  if (kcal != null) return kcal;
  const kj = nombreDe(n["energy-kj_100g"]) ?? nombreDe(n["energy_100g"]);
  return kj == null ? null : Math.round(kj / OPEN_FOOD_FACTS.KJ_PAR_KCAL);
}

function texte(v: unknown): string | null {
  if (Array.isArray(v)) return texte(v[0]);
  return typeof v === "string" && v.trim() ? v.trim().slice(0, JOURNAL.NOM_MAX) : null;
}

export function alimentDepuisOff(produit: unknown): Aliment | null {
  if (!estObjet(produit) || !estObjet(produit.nutriments)) return null;
  const code = texte(produit.code);
  const nom = texte(produit.product_name_fr) ?? texte(produit.product_name);
  if (!code || !/^\d{4,14}$/.test(code) || !nom) return null;
  const n = produit.nutriments;
  const kcal = energieKcal(n);
  const [proteines, glucides, lipides] = ["proteins_100g", "carbohydrates_100g", "fat_100g"].map((k) => nombreDe(n[k]));
  if (kcal == null || proteines == null || glucides == null || lipides == null) return null;
  if (kcal > JOURNAL.KCAL_100G_MAX || Math.max(proteines, glucides, lipides) > JOURNAL.MACRO_100G_MAX) return null;
  const portion = nombreDe(produit.serving_quantity);
  const marque = texte(produit.brands);
  return {
    source: "off",
    ref: code,
    nom,
    detail: marque,
    portionG: portion && portion <= JOURNAL.QUANTITE_MAX_G ? portion : null,
    kcal,
    proteines,
    glucides,
    lipides,
  };
}
