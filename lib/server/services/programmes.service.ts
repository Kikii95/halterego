import type { z } from "zod";
import { AppError } from "@/core/errors";
import type { ExercicePersoRecord, ProgrammePersoRecord } from "@/db/schema";
import {
  CATALOGUE_DU_CODE,
  PROGRAMMES,
  catalogueAvec,
  programme as programmeDuCode,
  type CatalogueExercices,
  type Exercice,
  type Programme,
} from "@/lib/training";
import {
  exercicePersoSchema,
  exercicesPersoSchema,
  joursDocumentSchema,
  programmePersoSchema,
  type ProgrammePersoSaisie,
} from "@/lib/validation/programme";
import type { DB } from "../repositories/base";
import { programmePersoRepository } from "../repositories/programme-perso.repo";

// Programmes et exercices d'un compte : ceux du code, plus les personnels (ADR-0005 § 1).
// Les écritures sont validées ici (forme par zod, existence des exercices contre le catalogue du compte) :
// l'import du carnet et le connecteur passent par elles. La donnée déjà présente n'est jamais réécrite.

export function lire<S extends z.ZodType>(schema: S, saisie: unknown): z.infer<S> {
  const parsed = schema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  return parsed.data;
}

function exerciceDepuisLigne(ligne: ExercicePersoRecord): Exercice {
  const { id, nom, primaires, secondaires, materiel, polyarticulaire, unite, aCocher } = ligne;
  const lu = exercicePersoSchema.safeParse({ id, nom, primaires, secondaires, materiel, polyarticulaire, unite, aCocher });
  if (!lu.success) throw new AppError("internal_error", `Exercice personnel illisible : ${id}`);
  return lu.data;
}

function programmeDepuisLigne(ligne: ProgrammePersoRecord): Programme {
  const jours = joursDocumentSchema.safeParse(ligne.jours);
  if (!jours.success) throw new AppError("internal_error", `Programme personnel illisible : ${ligne.id}`);
  return {
    id: ligne.id,
    nom: ligne.nom,
    description: ligne.description,
    seancesParSemaine: ligne.seancesParSemaine,
    jours: jours.data.map((j) => ({ id: j.jourId, nom: j.nom, creneaux: j.creneaux, maison: j.maison ?? null })),
  };
}

// Le catalogue du compte : exercices du code et exercices personnels.
export async function catalogueDuCompte(accountId: string, database?: DB): Promise<CatalogueExercices> {
  const lignes = await programmePersoRepository.listerExercices(accountId, database);
  return lignes.length === 0 ? CATALOGUE_DU_CODE : catalogueAvec(lignes.map(exerciceDepuisLigne));
}

// Un programme du code, sinon un programme personnel du compte ; null s'il n'existe nulle part.
export async function programmeDuCompte(accountId: string, id: string, database?: DB): Promise<Programme | null> {
  const duCode = programmeDuCode(id);
  if (duCode) return duCode;
  const ligne = await programmePersoRepository.findProgrammePerso(accountId, id, database);
  return ligne ? programmeDepuisLigne(ligne) : null;
}

export async function programmesDuCompte(accountId: string): Promise<Programme[]> {
  const lignes = await programmePersoRepository.listerProgrammes(accountId);
  return [...PROGRAMMES, ...lignes.map(programmeDepuisLigne)];
}

export interface BilanEcritureExercices {
  crees: number;
  existants: number;
}

// Rejouable : un exercice déjà là (même identifiant) reste tel quel et compte parmi les existants.
export async function ecrireExercicesPerso(accountId: string, saisie: unknown, database?: DB): Promise<BilanEcritureExercices> {
  const exercices = lire(exercicesPersoSchema, saisie);
  let crees = 0;
  for (const ex of exercices) {
    const cree = await programmePersoRepository.ajouterExercice({ accountId, ...ex }, database);
    if (cree) crees += 1;
  }
  return { crees, existants: exercices.length - crees };
}

type CreneauCitant = { exerciceId: string; variante?: { exerciceId: string } | null | undefined };

interface ProgrammeCitant {
  jours: readonly { creneaux: readonly CreneauCitant[]; maison?: readonly CreneauCitant[] | null | undefined }[];
}

// Les exercices cités par un programme, variantes et version maison comprises.
export function exercicesCites(programme: ProgrammeCitant): string[] {
  const ids = programme.jours.flatMap((j) =>
    [...j.creneaux, ...(j.maison ?? [])].flatMap((c) => (c.variante ? [c.exerciceId, c.variante.exerciceId] : [c.exerciceId])),
  );
  return [...new Set(ids)];
}

// La saisie d'un programme, validée : sa forme par zod, puis chaque exercice cité contre le catalogue du compte.
export async function programmeValide(accountId: string, saisie: unknown, database?: DB): Promise<ProgrammePersoSaisie> {
  const programme = lire(programmePersoSchema, saisie);
  const catalogue = await catalogueDuCompte(accountId, database);
  const inconnu = exercicesCites(programme).find((id) => !catalogue.has(id));
  if (inconnu) throw new AppError("validation_error", `Exercice inconnu : ${inconnu}`);
  return programme;
}

// Vrai si le programme a été créé, faux s'il existait déjà (il n'est alors pas réécrit).
export async function ecrireProgrammePerso(accountId: string, saisie: unknown, database?: DB): Promise<boolean> {
  const { id, nom, description, seancesParSemaine, jours } = await programmeValide(accountId, saisie, database);
  return programmePersoRepository.ajouterProgramme({ accountId, id, nom, description, seancesParSemaine, jours }, database);
}
