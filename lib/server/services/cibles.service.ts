import type { BilanRecord, ProfilRecord } from "@/db/schema";
import { calculerCibles, entreeDepuisProfil, type Cibles } from "@/lib/nutrition";

// Les cibles d'un jour : le profil, et la dépense du dernier bilan appliqué s'il y en a un.
// Un objectif changé après le bilan s'applique tout de suite : seule la dépense vient du bilan.

export function ciblesActives(profil: ProfilRecord, jour: string, bilan: BilanRecord | null): Cibles {
  const entree = entreeDepuisProfil(profil, jour);
  if (!bilan) return calculerCibles(entree);
  return calculerCibles({ ...entree, poidsKg: bilan.tendanceKg ?? entree.poidsKg }, { kcal: bilan.depenseRetenue, etapes: bilan.etapes });
}
