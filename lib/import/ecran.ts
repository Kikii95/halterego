import { IMPORT_CARNET, IMPORT_ECRAN } from "@/core/constants";

// Aides de l'écran d'import du carnet : lecture du fichier déposé, tailles, erreurs de la route. Pures, sans base.

const { CLES_EXPORT, OCTETS_PAR_KIO, SEUIL_PLURIEL, STATUT, ROUTE_CONSENTEMENT, ROUTE_PROFIL, ROUTE_CONNEXION } = IMPORT_ECRAN;
const FORMAT_NOMBRE = new Intl.NumberFormat("fr-FR");

export type ExportCarnet = Record<string, unknown>;

export type LectureFichier = { ok: true; export: ExportCarnet } | { ok: false; error: string };

export interface ActionErreur {
  libelle: string;
  href: string;
}

export interface ErreurImport {
  message: string;
  action: ActionErreur | null;
}

export function formaterNombre(n: number): string {
  return FORMAT_NOMBRE.format(n);
}

export function pluriel(n: number, singulier: string, plusieurs: string): string {
  return `${formaterNombre(n)} ${n < SEUIL_PLURIEL ? singulier : plusieurs}`;
}

export function tailleLisible(octets: number): string {
  return `${formaterNombre(Math.max(1, Math.round(octets / OCTETS_PAR_KIO)))} Ko`;
}

// Refus avant même de lire le fichier : la route n'accepte pas plus de 4 Mio.
export function refusTaille(octets: number): string | null {
  if (octets <= IMPORT_CARNET.TAILLE_MAX_OCTETS) return null;
  const limite = IMPORT_CARNET.TAILLE_MAX_OCTETS / (OCTETS_PAR_KIO * OCTETS_PAR_KIO);
  return `Ce fichier pèse ${tailleLisible(octets)} : la limite est de ${limite} Mio. Un export du carnet est bien plus léger, c'est sans doute un autre fichier.`;
}

const estObjet = (v: unknown): v is ExportCarnet => typeof v === "object" && v !== null && !Array.isArray(v);

// Le texte du fichier doit être un objet JSON qui porte au moins une collection du carnet.
export function lireTexteExport(texte: string): LectureFichier {
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    return { ok: false, error: "Ce fichier n'est pas du JSON lisible. Choisis le fichier d'export enregistré depuis le carnet." };
  }
  if (!estObjet(brut) || !CLES_EXPORT.some((cle) => cle in brut)) {
    return { ok: false, error: "Ce fichier ne ressemble pas à un export du carnet : aucune de ses rubriques (séances, repas, pesées, programmes…) n'y figure." };
  }
  return { ok: true, export: brut };
}

const ERREUR_SESSION: ErreurImport = {
  message: "Ta session a expiré : reconnecte-toi, puis reviens déposer le fichier.",
  action: { libelle: "Se connecter", href: ROUTE_CONNEXION },
};
const ERREUR_CONSENTEMENT: ErreurImport = {
  message: "Le consentement aux données de santé manque : les repas et les pesées en sont, rien n'est importé sans lui.",
  action: { libelle: "Donner le consentement", href: ROUTE_CONSENTEMENT },
};
const ERREUR_PROFIL: ErreurImport = {
  message: "Le profil manque : le carnet n'a ni sexe, ni niveau d'activité, ni objectif, il faut les renseigner d'abord.",
  action: { libelle: "Créer le profil", href: ROUTE_PROFIL },
};
export const ERREUR_RESEAU: ErreurImport = {
  message: "Pas de connexion : l'import a besoin du réseau. Rien n'a été envoyé ni écrit, réessaie une fois en ligne.",
  action: null,
};

// Le statut de la route dit quoi faire ; le message du serveur sert pour les refus de contenu (400) et le reste.
export function erreurDepuisStatut(statut: number, message: string): ErreurImport {
  if (statut === STATUT.NON_CONNECTE) return ERREUR_SESSION;
  if (statut === STATUT.SANS_CONSENTEMENT) return ERREUR_CONSENTEMENT;
  if (statut === STATUT.SANS_PROFIL) return ERREUR_PROFIL;
  return { message, action: null };
}

export function prerequisManquants(p: { profil: boolean; consentement: boolean }): ActionErreur[] {
  return [
    ...(p.consentement ? [] : [{ libelle: "Donner le consentement", href: ROUTE_CONSENTEMENT }]),
    ...(p.profil ? [] : [{ libelle: "Créer le profil", href: ROUTE_PROFIL }]),
  ];
}
