import { nombre } from "@/lib/nutrition";
import type { Unite } from "./types";

// Une série lue : « 82,5 × 8 » ; en secondes, « 45 s » (« 10 kg × 45 s » avec un lest).
export function lectureSerie(unite: Unite, chargeKg: number | null, reps: number): string {
  if (unite === "s") return chargeKg ? `${nombre(chargeKg, 2)} kg × ${reps} s` : `${reps} s`;
  return chargeKg == null ? `à choisir × ${reps}` : `${nombre(chargeKg, 2)} × ${reps}`;
}

// L'unité qui suit une fourchette : « 8–12 » pour des répétitions, « 30–60 s » pour des secondes.
export const uniteFourchette = (unite: Unite): string => (unite === "s" ? " s" : "");
