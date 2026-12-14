import { SUIVI_REPAS } from "@/core/constants";
import { jourLong, nombre } from "@/lib/nutrition";
import type { JourRepas, MoyenneRepas } from "@/lib/nutrition";

// Les mots des écrans de repas : un jour sans saisie ne s'écrit jamais « 0 », un jour aux macros partielles s'écrit « ≥ ».

export const NON_SAISI = "non saisi";
export const MARQUE_PARTIEL = "≥";

export const libelleJourRepas = (jour: string, aujourdHui: string): string => (jour === aujourdHui ? "Aujourd'hui" : jourLong(jour));

const arrondi = (n: number): string => nombre(Math.round(n));

// kcal d'un jour : « 2 140 » ou « non saisi » ; jamais 0 pour un jour sans ligne.
export const lectureKcal = (j: Pick<JourRepas, "saisi" | "kcal">): string => (j.saisi && j.kcal != null ? arrondi(j.kcal) : NON_SAISI);

export const lectureProteines = (j: Pick<JourRepas, "saisi" | "proteinesG">): string =>
  j.saisi && j.proteinesG != null ? `${arrondi(j.proteinesG)} g` : "–";

// Glucides et lipides du jour : complets, « ≥ notés » quand une ligne libre n'en donne pas, un tiret sans saisie.
export function lectureMacros(j: Pick<JourRepas, "saisi" | "macrosPartielles">): string {
  if (!j.saisi) return "–";
  return j.macrosPartielles ? `${MARQUE_PARTIEL} notés` : "complets";
}

export function lectureMoyenne(valeur: number | null, unite: string): string {
  return valeur == null ? "–" : `${arrondi(valeur)} ${unite}`;
}

// « 5 jours saisis sur 7 », « 1 jour saisi sur 1 ».
export function lectureJoursSaisis(m: Pick<MoyenneRepas, "joursSaisis" | "joursTotal">): string {
  return `${m.joursSaisis} jour${m.joursSaisis > 1 ? "s" : ""} saisi${m.joursSaisis > 1 ? "s" : ""} sur ${m.joursTotal}`;
}

export const lecturePartiels = (n: number): string => `${n} jour${n > 1 ? "s" : ""} à macros partielles`;

export const moisDe = (jour: string): string => jour.slice(0, SUIVI_REPAS.LONGUEUR_MOIS);

const NB_MOIS = 12;

function decalerMois(mois: string, n: number): string {
  const [annee = 0, m = 1] = mois.split("-").map(Number);
  const total = annee * NB_MOIS + (m - 1) + n;
  return `${Math.floor(total / NB_MOIS)}-${String((total % NB_MOIS) + 1).padStart(2, "0")}`;
}

export const moisPrecedent = (mois: string): string => decalerMois(mois, -1);

// Jamais un mois qui n'a pas commencé : le dernier mois est celui d'aujourd'hui.
export function moisSuivant(mois: string, aujourdHui: string): string | null {
  const suivant = decalerMois(mois, 1);
  return suivant <= moisDe(aujourdHui) ? suivant : null;
}

export const libelleMois = (mois: string): string =>
  new Date(`${mois}-01T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

// Hauteur d'une barre face au jour le plus chargé de la période ; un jour sans saisie n'a pas de barre.
export function partsKcal(jours: readonly JourRepas[]): (number | null)[] {
  const max = Math.max(0, ...jours.map((j) => j.kcal ?? 0));
  return jours.map((j) => (j.kcal == null ? null : max > 0 ? j.kcal / max : 0));
}
