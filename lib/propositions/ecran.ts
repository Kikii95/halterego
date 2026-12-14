import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { comptes, type Fiche } from "./fiche";

// Aides des écrans des séances à proposer : paramètres d'URL, liens, textes de lecture. Pures, sans base.

const SEPARATEUR = " · ";
const FORMAT_NOMBRE = new Intl.NumberFormat("fr-FR");
const { ROUTE_LISTE, PARAM_RECHERCHE, PARAM_AFFICHEES, RECHERCHE_MAX, PAGE, AFFICHEES_MAX, SEUIL_PLURIEL } = PROPOSITIONS_ECRAN;

type ParametreBrut = string | string[] | undefined;

const premier = (v: ParametreBrut): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

export function pluriel(n: number, singulier: string, plusieurs: string): string {
  return `${FORMAT_NOMBRE.format(n)} ${n < SEUIL_PLURIEL ? singulier : plusieurs}`;
}

// La recherche de l'URL : première valeur, espaces de bord retirés, longueur bornée.
export function rechercheDepuisUrl(v: ParametreBrut): string {
  return premier(v).trim().slice(0, RECHERCHE_MAX);
}

// Nombre de fiches affichées : entier de 1 à AFFICHEES_MAX, sinon une page.
export function affichesDepuisUrl(v: ParametreBrut): number {
  const n = Number.parseInt(premier(v), 10);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, AFFICHEES_MAX) : PAGE;
}

export function tranche<T>(liste: readonly T[], affichees: number): { visibles: T[]; restantes: number } {
  const visibles = liste.slice(0, affichees);
  return { visibles, restantes: liste.length - visibles.length };
}

export function lienListe(recherche: string, affichees: number = PAGE): string {
  const params = new URLSearchParams();
  if (recherche) params.set(PARAM_RECHERCHE, recherche);
  if (affichees > PAGE) params.set(PARAM_AFFICHEES, String(affichees));
  const requete = params.toString();
  return requete ? `${ROUTE_LISTE}?${requete}` : ROUTE_LISTE;
}

export function lienFiche(id: string): string {
  return `${ROUTE_LISTE}/${encodeURIComponent(id)}`;
}

// L'identifiant d'une adresse de fiche ; null s'il est vide ou mal encodé (la page répond alors 404).
export function idDepuisAdresse(brut: string): string | null {
  try {
    const id = decodeURIComponent(brut);
    return id.trim() ? id : null;
  } catch {
    return null;
  }
}

export function sousTitre(f: Fiche): string {
  return [f.pour, f.duree].filter(Boolean).join(SEPARATEUR);
}

export function chiffresFiche(f: Fiche): string {
  const { exercices, series } = comptes(f);
  return [exercices > 0 && pluriel(exercices, "exercice", "exercices"), series > 0 && pluriel(series, "série", "séries")].filter(Boolean).join(SEPARATEUR);
}

export function lectureListe(total: number, trouvees: number, recherche: string): string {
  if (recherche) return `${pluriel(trouvees, "séance trouvée", "séances trouvées")} sur ${FORMAT_NOMBRE.format(total)}`;
  return `${pluriel(total, "séance", "séances")}, la plus récente d'abord`;
}

export function noteEcartees(ecartees: number): string | null {
  if (ecartees <= 0) return null;
  return `${pluriel(ecartees, "fiche illisible écartée", "fiches illisibles écartées")} de cette liste.`;
}

export function noteEntreesEcartees(ecartes: number): string | null {
  if (ecartes <= 0) return null;
  return `${pluriel(ecartes, "entrée illisible n'est pas affichée", "entrées illisibles ne sont pas affichées")} dans cette fiche.`;
}
