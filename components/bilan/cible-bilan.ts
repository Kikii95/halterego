import { MENTION_MANUELLE } from "@/components/profil/mention-cible";
import { nombre, signe } from "@/lib/nutrition";
import type { CibleReglee } from "@/lib/server/services/bilan.service";

// Ce que le bilan dit de la cible : la nouvelle, celle en vigueur, ou la calculée non appliquée quand la tienne est à la main.

export interface EtatCible {
  applique: boolean;
  reglee: boolean;
  // Nouvelle cible calculée moins la cible en vigueur.
  ecartKcal: number;
}

export function libelleCible({ applique, reglee, ecartKcal }: EtatCible): string {
  if (reglee) return "Cible calculée · non appliquée";
  return applique ? "Cible en vigueur" : `Nouvelle cible · ${signe(ecartKcal)} kcal`;
}

export function phraseCibleReglee({ kcalManuelle, proteinesManuellesG }: Pick<CibleReglee, "kcalManuelle" | "proteinesManuellesG">): string {
  const valeurs = [kcalManuelle != null ? `${nombre(kcalManuelle)} kcal` : null, proteinesManuellesG != null ? `${nombre(proteinesManuellesG)} g de protéines` : null];
  return `Ta cible reste ${MENTION_MANUELLE} : ${valeurs.filter(Boolean).join(", ")}. Le bilan met à jour la cible calculée, jamais la tienne.`;
}
