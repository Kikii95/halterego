import { AppError } from "@/core/errors";
import { IMPORT_CARNET } from "@/core/constants";
import { ecartsVides, estObjet, liste } from "./lecture-base";
import {
  lireFichesExternes,
  lirePesees,
  lireRepas,
  lireReglages,
  lireStock,
} from "./lecture-autres";
import { lireProgrammes } from "./lecture-programmes";
import { lireLogs, lirePlan } from "./lecture-seances";
import type { ExportLu } from "./types";

// Lecture tolérante de l'export du carnet (donnees.js:121-124). Champ absent, mal typé ou version inconnue : rien ne lève,
// l'illisible est écarté et compté par collection. Seuls une racine qui n'est pas un objet, un JSON invalide et un export
// au-dessus des bornes de `IMPORT_CARNET` sont refusés, par une erreur typée.

const { LIMITES_COLLECTIONS, LIMITES_CRENEAUX, TAILLE_MAX_OCTETS } = IMPORT_CARNET;

function refuser(message: string): never {
  throw new AppError("validation_error", message);
}

function borner(nom: string, taille: number, max: number): void {
  if (taille > max)
    refuser(`Export trop volumineux : ${nom} compte ${taille} entrées, la limite est ${max}.`);
}

function verifierBornes(racine: Record<string, unknown>): void {
  const logs = estObjet(racine.logs) ? Object.keys(racine.logs).length : 0;
  borner("logs", logs, LIMITES_COLLECTIONS.SEANCES);
  borner("meals", liste(racine.meals).length, LIMITES_COLLECTIONS.REPAS);
  borner("stock", liste(racine.stock).length, LIMITES_COLLECTIONS.STOCK);
  borner("weights", liste(racine.weights).length, LIMITES_COLLECTIONS.PESEES);
  borner(
    "seances_externes",
    liste(racine.seances_externes).length,
    LIMITES_COLLECTIONS.SEANCES_A_PROPOSER,
  );
  const programmes = liste(racine.programmes);
  borner("programmes", programmes.length, LIMITES_CRENEAUX.JOURNEES_MAX);
  for (const p of programmes) {
    if (estObjet(p))
      borner("exercices d'un programme", liste(p.ex).length, LIMITES_CRENEAUX.PAR_JOURNEE_MAX);
  }
}

// `brut` : l'export déjà décodé (JSON.parse).
export function lireExport(brut: unknown): ExportLu {
  if (!estObjet(brut))
    refuser("Ce fichier n'est pas un export du carnet (un objet JSON est attendu).");
  verifierBornes(brut);
  const ecarts = ecartsVides();
  const programmes = lireProgrammes(brut.programmes, ecarts);
  return {
    logs: lireLogs(brut.logs, ecarts),
    plan: lirePlan(brut.plan, ecarts),
    meals: lireRepas(brut.meals, ecarts),
    stock: lireStock(brut.stock, ecarts),
    weights: lirePesees(brut.weights, ecarts),
    settings: lireReglages(brut.settings),
    programmes,
    fiches: lireFichesExternes(brut.seances_externes, ecarts),
    ecarts,
  };
}

// `texte` : le corps reçu tel quel ; la taille est bornée avant tout décodage.
export function lireExportTexte(texte: string): ExportLu {
  const octets = new TextEncoder().encode(texte).length;
  if (octets > TAILLE_MAX_OCTETS)
    refuser(`Export trop volumineux : ${octets} octets, la limite est ${TAILLE_MAX_OCTETS}.`);
  let brut: unknown;
  try {
    brut = JSON.parse(texte);
  } catch {
    refuser("Export illisible : ce n'est pas du JSON valide (fichier tronqué ?).");
  }
  return lireExport(brut);
}
