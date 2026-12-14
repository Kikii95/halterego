import { nombre, signe, type CibleDuJour, type Cibles, type Etape } from "@/lib/nutrition";

// La cible dit d'où elle vient : calculée (rien à ajouter) ou « réglée à la main », avec le bonus d'un jour de séance.
// Là où le calcul se déplie, la cible calculée reste lisible à côté, non appliquée.

export const MENTION_MANUELLE = "réglée à la main";

type Cible = Cibles | CibleDuJour;

export const estManuelle = (c: Cible): c is CibleDuJour => "source" in c && c.source === "manuelle";

export function mentionCible(c: Cible): string | null {
  if (!estManuelle(c)) return null;
  return c.bonusKcal > 0 ? `${MENTION_MANUELLE} · ${signe(c.bonusKcal)} kcal jour de séance` : MENTION_MANUELLE;
}

export const lectureCalculee = (c: CibleDuJour): string => `calculée : ${nombre(c.cibleCalculeeKcal)} kcal, non appliquée`;

export function etapesAvecCalculee(c: Cible): Etape[] {
  if (!estManuelle(c)) return c.etapes;
  return [...c.etapes, { nom: "Cible calculée", formule: `non appliquée : la cible est ${MENTION_MANUELLE}`, resultat: `${nombre(c.cibleCalculeeKcal)} kcal` }];
}
