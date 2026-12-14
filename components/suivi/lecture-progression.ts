import { SUIVI_ECRAN } from "@/core/constants";
import { jourCourt, nombre, signe } from "@/lib/nutrition";
import type { PointProgression, Unite } from "@/lib/training";
import { mesureDe } from "./geometrie-progression";

// Les mots d'une progression : unités, écarts, phrases lues à la place du graphique.

export const uniteMesure = (unite: Unite): string => (unite === "s" ? "s" : "kg");
const majuscule = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const nomMesure = (unite: Unite): string => (unite === "s" ? "tenue la plus longue" : "force max estimée");

// Écart avec la séance précédente : vide à la première, « = » quand elle se vaut.
export function lectureEcart(ecart: number | null): string {
  if (ecart == null) return "";
  return Math.abs(ecart) < SUIVI_ECRAN.ECART_NUL ? "=" : signe(ecart, 1);
}

// La meilleure série de la séance : « 82,5 kg × 8 », ou « 45 s » pour une tenue.
export function lectureSerie(p: Pick<PointProgression, "meilleureSerie" | "dureeMaxS">, unite: Unite): string {
  if (!p.meilleureSerie) return "aucune série comptée";
  if (unite === "s") return `${nombre(p.meilleureSerie.reps)} s`;
  return `${nombre(p.meilleureSerie.chargeKg, 1)} kg × ${nombre(p.meilleureSerie.reps)}`;
}

// La phrase du graphique : de quoi à quoi, et le record.
export function phraseProgression(points: readonly PointProgression[], unite: Unite): string {
  const mesures = points.flatMap((p) => {
    const valeur = mesureDe(p);
    return valeur == null ? [] : [{ jour: p.jour, valeur }];
  });
  const premier = mesures.at(-1);
  const dernier = mesures[0];
  if (!premier || !dernier) return "Aucune mesure pour cet exercice.";
  const u = uniteMesure(unite);
  const record = points.find((p) => p.record);
  const fin = record ? `, meilleure le ${jourCourt(record.jour)} à ${nombre(mesureDe(record) ?? 0, 1)} ${u}` : "";
  if (mesures.length === 1) return `Une seule mesure : ${nombre(dernier.valeur, 1)} ${u} (${jourCourt(dernier.jour)}).`;
  return `${majuscule(nomMesure(unite))} de ${nombre(premier.valeur, 1)} ${u} le ${jourCourt(premier.jour)} à ${nombre(dernier.valeur, 1)} ${u} le ${jourCourt(dernier.jour)}${fin}.`;
}
