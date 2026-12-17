import { z } from "zod";
import { programmePersoSchema, exercicePersoSchema, type ExercicePersoEntree, type ProgrammePersoEntree } from "@/lib/validation/programme";
import type { CreneauForme } from "./editeur-forme";

// Validation du formulaire côté client : le schéma partagé du serveur (`lib/validation/programme.ts`), pas une copie.
// Seuls les messages sont reformulés (vide, trop petit, trop grand) et rattachés à l'endroit du champ fautif.

const NOMS_CHAMPS: Record<string, string> = {
  nom: "nom",
  description: "description",
  seancesParSemaine: "séances par semaine",
  jours: "journées",
  creneaux: "créneaux",
  maison: "version maison",
  exerciceId: "exercice",
  series: "séries",
  repsMin: "répétitions minimum",
  repsMax: "répétitions maximum",
  reposS: "repos",
  chargeDepartKg: "charge de départ",
  superset: "superset",
  zone: "zone",
  consigne: "consigne",
  geste: "lien du geste",
  sousTitre: "sous-titre",
  variante: "variante",
  primaires: "muscles principaux",
  secondaires: "muscles secondaires",
  materiel: "matériel",
  unite: "unité",
};

const locale = z.locales.fr();

// Un champ vide ou un texte qui n'est pas un nombre : « à remplir » ; une borne : « au moins… » / « au plus… ».
function message(issue: z.core.$ZodRawIssue): string {
  if (issue.code === "invalid_type" || (issue.code === "too_small" && issue.origin === "string" && issue.minimum === 1)) return "à remplir";
  if (issue.code === "too_small") return `au moins ${String(issue.minimum)}`;
  if (issue.code === "too_big") return `au plus ${String(issue.maximum)}`;
  const texte = locale.localeError(issue);
  return typeof texte === "string" ? texte : (texte?.message ?? "valeur invalide");
}

export interface ErreurSaisie {
  // Où : « Journée 2, créneau 3 · répétitions maximum ».
  lieu: string;
  message: string;
}

function lieu(chemin: readonly PropertyKey[]): string {
  const morceaux: string[] = [];
  let champ = "";
  let variante = false;
  for (let i = 0; i < chemin.length; i += 1) {
    const cle = chemin[i];
    const suivant = chemin[i + 1];
    if (cle === "jours" && typeof suivant === "number") { morceaux.push(`Journée ${suivant + 1}`); i += 1; }
    else if ((cle === "creneaux" || cle === "maison") && typeof suivant === "number") { morceaux.push(`${cle === "maison" ? "maison, " : ""}créneau ${suivant + 1}`); i += 1; }
    else if (cle === "variante") variante = true;
    else if (typeof cle === "string") champ = NOMS_CHAMPS[cle] ?? cle;
  }
  if (variante) champ = `variante, ${champ || "valeur"}`;
  const endroit = morceaux.join(", ");
  return [endroit, champ].filter(Boolean).join(" · ") || "Saisie";
}

function erreurs(resultat: z.ZodSafeParseResult<unknown>): ErreurSaisie[] {
  if (resultat.success) return [];
  return resultat.error.issues.map((i) => ({ lieu: lieu(i.path), message: i.message }));
}

const options = { error: message };

export const erreursProgramme = (entree: ProgrammePersoEntree): ErreurSaisie[] => erreurs(programmePersoSchema.safeParse(entree, options));

export const erreursExercice = (entree: ExercicePersoEntree): ErreurSaisie[] => erreurs(exercicePersoSchema.safeParse(entree, options));

// Un « A » doit être suivi de son « B », un « B » doit suivre un « A » : sinon l'étape se fait seule. Conseil, jamais un refus
// (un programme importé du carnet peut en porter un orphelin).
export function avertissementSuperset(creneaux: readonly CreneauForme[], index: number): string | null {
  const rang = creneaux[index]?.superset;
  if (rang === "A" && creneaux[index + 1]?.superset !== "B") return "Un « A » est suivi d'un « B » : le créneau d'après n'est pas un « B ».";
  if (rang === "B" && creneaux[index - 1]?.superset !== "A") return "Un « B » suit un « A » : le créneau d'avant n'est pas un « A ».";
  return null;
}
