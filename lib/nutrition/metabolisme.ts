import { NUTRITION } from "@/core/constants";
import { nombre } from "./format";
import type { EntreeNutrition, Etape, FormuleMetabolisme } from "./types";

// Métabolisme de base (kcal/jour).
// - Mifflin MD, St Jeor ST et al. « A new predictive equation for resting energy expenditure in healthy
//   individuals ». Am J Clin Nutr 1990;51(2):241-7. Formule par défaut.
// - Cunningham JJ. « Body composition as a determinant of energy expenditure ». Am J Clin Nutr
//   1991;54(6):963-9. Retenue dès que la masse grasse est connue : la plus proche de la mesure chez les
//   sportifs (méta-analyse O'Neill et al., Sports Med Open 2023, 29 études).
// - Katch-McArdle (370 + 21,6 × masse maigre), affichée en comparaison seulement.

const { MIFFLIN, CUNNINGHAM, KATCH_MCARDLE, POURCENT } = NUTRITION;

export function masseMaigreKg(poidsKg: number, masseGrassePct: number): number {
  return poidsKg * (1 - masseGrassePct / POURCENT);
}

export function mifflin(e: Pick<EntreeNutrition, "sexe" | "poidsKg" | "tailleCm" | "age">): number {
  const constante = e.sexe === "homme" ? MIFFLIN.HOMME : MIFFLIN.FEMME;
  return MIFFLIN.POIDS * e.poidsKg + MIFFLIN.TAILLE * e.tailleCm - MIFFLIN.AGE * e.age + constante;
}

export function cunningham(masseMaigre: number): number {
  return CUNNINGHAM.BASE + CUNNINGHAM.MASSE_MAIGRE * masseMaigre;
}

export function katchMcArdle(masseMaigre: number): number {
  return KATCH_MCARDLE.BASE + KATCH_MCARDLE.MASSE_MAIGRE * masseMaigre;
}

export interface Metabolisme {
  kcal: number;
  formule: FormuleMetabolisme;
  etape: Etape;
}

export function metabolismeDeBase(e: EntreeNutrition): Metabolisme {
  if (e.masseGrassePct != null) {
    const mm = masseMaigreKg(e.poidsKg, e.masseGrassePct);
    const kcal = cunningham(mm);
    return {
      kcal,
      formule: "cunningham",
      etape: {
        nom: "Métabolisme de base (Cunningham)",
        formule: `${CUNNINGHAM.BASE} + ${nombre(CUNNINGHAM.MASSE_MAIGRE)} × ${nombre(mm, 1)} kg de masse maigre`,
        resultat: `${nombre(kcal)} kcal`,
      },
    };
  }
  const kcal = mifflin(e);
  const constante = e.sexe === "homme" ? `+ ${MIFFLIN.HOMME}` : `− ${Math.abs(MIFFLIN.FEMME)}`;
  return {
    kcal,
    formule: "mifflin",
    etape: {
      nom: "Métabolisme de base (Mifflin-St Jeor)",
      formule: `${MIFFLIN.POIDS} × ${nombre(e.poidsKg, 1)} + ${nombre(MIFFLIN.TAILLE, 2)} × ${nombre(e.tailleCm)} − ${MIFFLIN.AGE} × ${e.age} ${constante}`,
      resultat: `${nombre(kcal)} kcal`,
    },
  };
}
