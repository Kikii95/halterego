import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { lienFiche } from "./ecran";
import { sansAccents, type ExerciceFiche, type Fiche } from "./fiche";

// Aides de la feuille imprimable d'une séance à proposer. Pures, sans base.
// Parité avec le PDF du carnet (design/carnet-muscu/src/js/seances-pdf.js:96-97) : le « pour qui » et l'identifiant n'y figurent pas.

const SEPARATEUR = " · ";
const SEPARATEUR_NOM = "-";
const NON_ALPHANUMERIQUE = /[^a-z0-9]+/g;
const BORDS_TIRET = /^-+|-+$/g;

// Le titre du document donne le nom de fichier proposé à l'enregistrement en PDF.
export function titreDocument(f: Fiche): string {
  const nom = sansAccents(f.titre).replace(NON_ALPHANUMERIQUE, SEPARATEUR_NOM).replace(BORDS_TIRET, "");
  return nom || PROPOSITIONS_ECRAN.NOM_FICHIER_DEFAUT;
}

// Sous le titre de la feuille : la durée seulement.
export function metaFeuille(f: Fiche): string {
  return f.duree ?? "";
}

export function mesuresExercice(x: ExerciceFiche): string {
  return [x.series, x.repos && `repos ${x.repos}`].filter(Boolean).join(SEPARATEUR);
}

export function numeroExercice(x: ExerciceFiche): string | null {
  return x.numero ? String(x.numero).padStart(PROPOSITIONS_ECRAN.CHIFFRES_NUMERO, "0") : null;
}

export function lienImprimer(id: string): string {
  return `${lienFiche(id)}/${PROPOSITIONS_ECRAN.SOUS_ROUTE_IMPRIMER}`;
}
