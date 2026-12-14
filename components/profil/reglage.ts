import { lireDecimal } from "@/components/shared/lire-decimal";
import { cibleManuelleSchema, tourBrasSchema } from "@/lib/validation/profil";
import { cibleDuJour, type CibleDuJour, type Cibles, type EntreeNutrition, type ReglageCible } from "@/lib/nutrition";

// Le réglage de la cible à la main et le tour de bras : ce qu'on tape (texte), ce qu'on envoie, ce qu'on en dit.
// Les bornes et les messages sont ceux du serveur (lib/validation/profil) : rien n'est redéfini ici.

export interface BrouillonCible {
  kcal: string;
  proteines: string;
  bonus: string;
}

export type VerifCible = { ok: true; saisie: ReglageCible } | { ok: false; erreur: string };
export type VerifBras = { ok: true; tourBrasCm: number | null } | { ok: false; erreur: string };

export const estReglee = (r: ReglageCible): boolean => r.kcalManuelle != null || r.proteinesManuellesG != null;

const texte = (n: number | null): string => (n == null ? "" : String(n));

export const brouillonDepuisReglage = (r: ReglageCible): BrouillonCible => ({
  kcal: texte(r.kcalManuelle),
  proteines: texte(r.proteinesManuellesG),
  bonus: texte(r.bonusSeanceKcal),
});

// Un texte rempli mais illisible doit refuser, pas devenir « pas de réglage » : on le passe tel quel au schéma (NaN).
const lire = (t: string): number | null => (t.trim() === "" ? null : (lireDecimal(t) ?? Number.NaN));

export function verifierCible(b: BrouillonCible): VerifCible {
  if (b.kcal.trim() === "" && b.proteines.trim() === "") {
    return { ok: false, erreur: "Règle la cible ou les protéines, ou reviens au calcul" };
  }
  const lu = cibleManuelleSchema.safeParse({ kcalManuelle: lire(b.kcal), proteinesManuellesG: lire(b.proteines), bonusSeanceKcal: lire(b.bonus) });
  if (!lu.success) return { ok: false, erreur: lu.error.issues[0]?.message ?? "Réglage invalide" };
  return { ok: true, saisie: lu.data };
}

export function verifierTourBras(b: string): VerifBras {
  const lu = tourBrasSchema.safeParse({ tourBrasCm: lire(b) });
  if (!lu.success) return { ok: false, erreur: lu.error.issues[0]?.message ?? "Tour de bras invalide" };
  return { ok: true, tourBrasCm: lu.data.tourBrasCm };
}

export interface ApercuReglage {
  cibles: Cibles | CibleDuJour;
  // Total d'un jour de séance, seulement si la cible est à la main avec un bonus : sinon il n'y a rien à ajouter.
  kcalJourDeSeance: number | null;
}

// L'aperçu du profil : la cible calculée, ou celle réglée à la main avec la calculée à côté (ADR-0005 § 3).
export function apercuReglage(calculee: Cibles, reglage: ReglageCible | null, entree: EntreeNutrition): ApercuReglage {
  if (!reglage || !estReglee(reglage)) return { cibles: calculee, kcalJourDeSeance: null };
  const cibles = cibleDuJour(calculee, reglage, false, entree);
  const avecBonus = cibleDuJour(calculee, reglage, true, entree);
  return { cibles, kcalJourDeSeance: avecBonus.bonusKcal > 0 ? avecBonus.kcal : null };
}
