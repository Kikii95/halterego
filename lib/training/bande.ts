import { jourChoisiValide } from "./jour-passe";
import type { EtatJour, JourDeLaSemaine } from "./semaine";

// Ce que la bande de la semaine dit de chaque jour : mots, initiales, et les gestes qu'un jour touché propose.

export const MOT_ETAT: Record<EtatJour, string> = {
  faite: "faite",
  "en-cours": "en cours",
  prevue: "prévue",
  manquee: "manquée",
  repos: "repos",
};

// Indexés par jour de semaine, 1 = lundi … 7 = dimanche (l'indice 0 est vide).
const NOMS = ["", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

export const JOURS_DE_SEMAINE = [1, 2, 3, 4, 5, 6, 7] as const;

export function nomJourSemaine(jourSemaine: number): string {
  return NOMS[jourSemaine] ?? "";
}

export function initialeJour(jourSemaine: number): string {
  return nomJourSemaine(jourSemaine).charAt(0).toUpperCase();
}

export function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

// Le numéro du jour dans le mois, lu dans la date AAAA-MM-JJ (sans conversion : un jour du journal n'est pas un instant).
export function numeroDuJour(jour: string): number {
  return Number(jour.slice(-2));
}

// Journées du programme actif par identifiant : le nom d'une journée prévue ou faite.
export function nomDeJournee(jours: readonly { id: string; nom: string }[], jourId: string | null | undefined): string | null {
  if (!jourId) return null;
  return jours.find((j) => j.id === jourId)?.nom ?? null;
}

// Libellé lu par un lecteur d'écran : « Jeudi : prévue, Haut du corps ».
export function libelleJour(j: JourDeLaSemaine, nomJournee: string | null): string {
  const base = `${majuscule(nomJourSemaine(j.jourSemaine))} ${numeroDuJour(j.jour)} : ${MOT_ETAT[j.etat]}`;
  return nomJournee ? `${base}, ${nomJournee}` : base;
}

export interface GestesDuJour {
  // Ouvrir le carnet de ce jour (aujourd'hui, ou un jour passé noté après coup) ; null pour un jour à venir ou hors plage.
  carnet: { href: string; verbe: string } | null;
  // Séances déjà notées ce jour-là, vers leur détail.
  seances: { href: string; terminee: boolean }[];
}

export function gestesDuJour(j: JourDeLaSemaine, aujourdHui: string): GestesDuJour {
  const seances = j.seances.map((s) => ({ href: `/seance/${s.id}`, terminee: s.terminee }));
  if (j.jour === aujourdHui) {
    const reprendre = j.etat === "en-cours";
    return { carnet: { href: "/seance", verbe: reprendre ? "Reprendre la séance" : "Ouvrir la séance du jour" }, seances: reprendre ? [] : seances };
  }
  if (j.seances.length > 0 || !jourChoisiValide(j.jour, aujourdHui)) return { carnet: null, seances };
  return { carnet: { href: `/seance?date=${j.jour}`, verbe: "Saisir une séance ce jour-là" }, seances };
}
