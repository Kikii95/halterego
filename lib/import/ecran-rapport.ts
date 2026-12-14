import { ISSUE_REGLAGE } from "@/core/constants";
import type { RapportImport } from "@/lib/import/carnet/rapport";
import { formaterNombre, pluriel } from "./ecran";

// Libellés du rapport de l'import : comptes par table, ce qui est écarté, ce que devient chaque réglage. Purs, sans base.

type Comptes = RapportImport["comptes"];
type Issue = (typeof ISSUE_REGLAGE)[keyof typeof ISSUE_REGLAGE];

export interface ReglagesCarnet {
  tourBrasCm: number | null;
  cibleCarnet: { kcal: number | null; proteinesG: number | null; bonusKcal: number | null } | null;
}

export interface LigneCompte {
  cle: keyof Comptes;
  libelle: string;
  total: number;
  ajoutes: number | null;
  existants: number | null;
}

const LIBELLE_COMPTE: Record<keyof Comptes, string> = {
  journees: "Journées de programme",
  exercicesPerso: "Exercices personnels",
  planning: "Jours du planning",
  seances: "Séances faites",
  series: "Séries",
  repas: "Repas",
  stock: "Produits du stock",
  pesees: "Pesées",
  seancesAProposer: "Séances à proposer",
};

const LIBELLE_COLLECTION: Record<string, string> = {
  logs: "Séances",
  plan: "Planning",
  meals: "Repas",
  stock: "Stock",
  weights: "Pesées",
  programmes: "Programmes",
  seances_externes: "Séances à proposer",
};

export const libelleCollection = (collection: string): string => LIBELLE_COLLECTION[collection] ?? collection;

const CLES = Object.keys(LIBELLE_COMPTE) as (keyof Comptes)[];

// Une ligne par table, dans l'ordre de l'écran ; `crees` et `existants` seulement après un import.
export function lignesComptes(comptes: Comptes, crees?: Comptes, existants?: Comptes): LigneCompte[] {
  return CLES.map((cle) => ({
    cle,
    libelle: LIBELLE_COMPTE[cle],
    total: comptes[cle],
    ajoutes: crees ? crees[cle] : null,
    existants: existants ? existants[cle] : null,
  }));
}

export const totalDe = (comptes: Comptes): number => CLES.reduce((somme, cle) => somme + comptes[cle], 0);

// Le bilan d'un import : un second passage ne dit « 0 ajouté » qu'avec calme, rien n'a échoué.
export function bilanAjoutes(crees: Comptes): string {
  const n = totalDe(crees);
  return n === 0 ? "0 ajouté : tout était déjà là." : `${pluriel(n, "ligne ajoutée", "lignes ajoutées")}.`;
}

export function phraseSource(source: RapportImport["sourceProgrammes"]): string {
  return source === "export"
    ? "Programmes lus dans ton fichier."
    : "Ton fichier n'avait pas de programme lisible : les trois séances types du carnet sont reprises.";
}

const LIBELLE_ISSUE: Record<"tourBras" | "cible", Record<Issue, string>> = {
  tourBras: {
    [ISSUE_REGLAGE.APPLIQUE]: "Tour de bras repris du carnet.",
    [ISSUE_REGLAGE.DEJA_RENSEIGNE]: "Tour de bras déjà renseigné dans ton profil : gardé tel quel.",
    [ISSUE_REGLAGE.NON_DEMANDE]: "Tour de bras non repris.",
    [ISSUE_REGLAGE.ABSENT]: "Le carnet n'a pas de tour de bras.",
    [ISSUE_REGLAGE.HORS_BORNES]: "Tour de bras du carnet hors des bornes acceptées : ignoré.",
  },
  cible: {
    [ISSUE_REGLAGE.APPLIQUE]: "Cible du carnet reprise, affichée « réglée à la main ».",
    [ISSUE_REGLAGE.DEJA_RENSEIGNE]: "Cible déjà renseignée : gardée telle quelle.",
    [ISSUE_REGLAGE.NON_DEMANDE]: "Cible du carnet non reprise : tu ne l'as pas demandé, la cible calculée reste.",
    [ISSUE_REGLAGE.ABSENT]: "Le carnet n'a pas de cible.",
    [ISSUE_REGLAGE.HORS_BORNES]: "Cible du carnet hors des bornes acceptées : ignorée, la cible calculée reste.",
  },
};

export const libelleIssue = (reglage: "tourBras" | "cible", issue: Issue): string => LIBELLE_ISSUE[reglage][issue];

// La cible du carnet en une ligne : « 2 700 kcal · 130 g de protéines · +200 kcal les jours de séance ».
export function libelleCible(cible: NonNullable<ReglagesCarnet["cibleCarnet"]>): string {
  return [
    cible.kcal !== null && `${formaterNombre(cible.kcal)} kcal`,
    cible.proteinesG !== null && `${formaterNombre(cible.proteinesG)} g de protéines`,
    cible.bonusKcal !== null && `+${formaterNombre(cible.bonusKcal)} kcal les jours de séance`,
  ]
    .filter(Boolean)
    .join(" · ");
}
