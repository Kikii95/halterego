import { SAISIE_SEANCE, TIME } from "@/core/constants";
import { decalerJour, ecartJours } from "@/lib/nutrition";

// Séance d'un jour passé : on la note maintenant, mais ses heures tombent le jour choisi (même heure, n jours plus tôt),
// pour que la durée reste celle de la séance réelle.

const MS_PAR_JOUR = TIME.HOURS_PER_DAY * TIME.MINUTES_PER_HOUR * TIME.MS_PER_MINUTE;

// Le plus ancien jour qu'on peut choisir : la borne de saisie du serveur, moins une marge pour la file rejouée.
export function plusAncienJourChoisi(aujourdHui: string): string {
  return decalerJour(aujourdHui, -(SAISIE_SEANCE.RETARD_MAX_JOURS - SAISIE_SEANCE.JOUR_PASSE_MARGE_JOURS));
}

export function jourChoisiValide(date: string, aujourdHui: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= aujourdHui && date >= plusAncienJourChoisi(aujourdHui);
}

// Ce qu'on retranche à l'heure réelle pour dater une saisie dans le jour choisi (0 pour aujourd'hui).
export function decalageJourPasseMs(date: string, aujourdHui: string): number {
  return Math.max(0, ecartJours(date, aujourdHui)) * MS_PAR_JOUR;
}
