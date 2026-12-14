import { AppError } from "@/core/errors";
import { exercicePersoSchema, idPersoSchema } from "@/lib/validation/programme";
import { planningRepository } from "../repositories/planning.repo";
import { programmePersoRepository } from "../repositories/programme-perso.repo";
import { seanceRepository } from "../repositories/seance.repo";
import { transactionRepository } from "../repositories/transaction.repo";
import { ecrireProgrammePerso, exercicesCites, lire, programmeValide, programmesDuCompte } from "./programmes.service";
import { choisirProgramme } from "./seance-ecriture.service";

// Édition des programmes et exercices personnels (ADR-0005 § 1) : création, mise à jour, suppression, programme actif.
// Aucune cascade : les séances et les séries déjà notées gardent leurs données, même si leur programme ou leur exercice disparaît.

const MESSAGE_PROGRAMME_ABSENT = "Programme introuvable";
const MESSAGE_EXERCICE_ABSENT = "Exercice introuvable";
const MESSAGE_PROGRAMME_ACTIF = "Ce programme est le programme actif : choisis-en un autre avant de le supprimer";

// Création : refuse un identifiant déjà pris (écrire_programme du connecteur, lui, rejoue sans erreur).
export async function creerProgrammePerso(accountId: string, saisie: unknown): Promise<void> {
  if (!(await ecrireProgrammePerso(accountId, saisie))) throw new AppError("conflict", "Un programme porte déjà cet identifiant");
}

// Réécrit le programme (nom, description, rythme, journées). Un jour de semaine du planning dont la journée a disparu retourne au repos.
export async function mettreAJourProgrammePerso(accountId: string, saisie: unknown): Promise<void> {
  const { id, nom, description, seancesParSemaine, jours } = await programmeValide(accountId, saisie);
  await transactionRepository.dansUneTransaction(async (tx) => {
    const champs = { accountId, id, nom, description, seancesParSemaine, jours };
    if (!(await programmePersoRepository.modifierProgramme(champs, tx))) throw new AppError("not_found", MESSAGE_PROGRAMME_ABSENT);
    await planningRepository.retirerJoursHors(accountId, id, jours.map((j) => j.jourId), tx);
  });
}

// Le programme actif ne se supprime pas : il faut d'abord en choisir un autre (refus `conflict`, rien n'est changé en silence).
// Son planning part avec lui ; ses séances passées restent dans l'historique.
export async function supprimerProgrammePerso(accountId: string, saisie: unknown): Promise<void> {
  const { id } = lire(idPersoSchema, saisie);
  await transactionRepository.dansUneTransaction(async (tx) => {
    if ((await seanceRepository.findProgramme(accountId, tx))?.programmeId === id) throw new AppError("conflict", MESSAGE_PROGRAMME_ACTIF);
    await planningRepository.retirerPlanning(accountId, id, tx);
    if (!(await programmePersoRepository.supprimerProgramme(accountId, id, tx))) throw new AppError("not_found", MESSAGE_PROGRAMME_ABSENT);
  });
}

// Le programme actif : un programme du code ou un programme personnel du compte.
export async function choisirProgrammeActif(accountId: string, programmeId: string): Promise<void> {
  await choisirProgramme(accountId, { programmeId });
}

export async function creerExercicePerso(accountId: string, saisie: unknown): Promise<void> {
  const exercice = lire(exercicePersoSchema, saisie);
  if (!(await programmePersoRepository.ajouterExercice({ accountId, ...exercice }))) {
    throw new AppError("conflict", "Un exercice porte déjà cet identifiant");
  }
}

// Remplace la fiche d'un exercice existant ; les programmes qui le citent le voient aussitôt.
export async function mettreAJourExercicePerso(accountId: string, saisie: unknown): Promise<void> {
  const exercice = lire(exercicePersoSchema, saisie);
  if (!(await programmePersoRepository.modifierExercice({ accountId, ...exercice }))) throw new AppError("not_found", MESSAGE_EXERCICE_ABSENT);
}

// Connecteur : crée l'exercice, ou remplace sa fiche s'il existe (même identifiant, même état final). Vrai s'il a été créé.
export async function ecrireExercicePerso(accountId: string, saisie: unknown): Promise<boolean> {
  const exercice = lire(exercicePersoSchema, saisie);
  if (await programmePersoRepository.ajouterExercice({ accountId, ...exercice })) return true;
  await programmePersoRepository.modifierExercice({ accountId, ...exercice });
  return false;
}

// Refus `conflict` tant qu'un programme du compte cite l'exercice : le retirer d'abord du programme.
export async function supprimerExercicePerso(accountId: string, saisie: unknown): Promise<void> {
  const { id } = lire(idPersoSchema, saisie);
  const citant = (await programmesDuCompte(accountId)).find((p) => exercicesCites(p).includes(id));
  if (citant) throw new AppError("conflict", `Exercice utilisé par le programme « ${citant.nom} »`);
  if (!(await programmePersoRepository.supprimerExercice(accountId, id))) throw new AppError("not_found", MESSAGE_EXERCICE_ABSENT);
}
