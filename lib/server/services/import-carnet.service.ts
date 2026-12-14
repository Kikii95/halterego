import { IMPORT_CARNET } from "@/core/constants";
import { AppError } from "@/core/errors";
import { convertir, type Conversion, type ReglagesProposes } from "@/lib/import/carnet/conversion";
import { lireExport } from "@/lib/import/carnet/lecture";
import type { RapportImport } from "@/lib/import/carnet/rapport";
import { importCarnetSchema } from "@/lib/validation/import";
import { profilRepository } from "../repositories/profil.repo";
import { transactionRepository } from "../repositories/transaction.repo";
import { hasRequiredConsent } from "./consent.service";
import {
  ecrireEntrainement,
  ecrireNutritionEtProposees,
  ecrireReglages,
  type Comptes,
  type ReglagesAppliques,
} from "./import-carnet-ecriture";
import { lire } from "./programmes.service";

// Import unique de l'export du carnet (ADR-0005 § 8) : l'aperçu ne touche pas la base, l'import écrit tout dans une
// transaction (tout ou rien) et se rejoue sans rien ajouter. Le moteur pur `lib/import/carnet` lit et convertit.

export interface OptionsImport {
  // Cible calorique du carnet : reprise seulement si l'utilisateur l'a demandé.
  reprendreCible: boolean;
}

export interface ApercuImport {
  essai: true;
  rapport: RapportImport;
  reglages: ReglagesProposes;
  // Ce qui manque avant d'importer pour de bon.
  prerequis: { profil: boolean; consentement: boolean };
}

export interface ResultatImport {
  essai: false;
  rapport: RapportImport;
  crees: Comptes;
  existants: Comptes;
  reglages: ReglagesAppliques;
}

const COMPTES_VIDES: Comptes = {
  journees: 0,
  exercicesPerso: 0,
  planning: 0,
  seances: 0,
  series: 0,
  repas: 0,
  stock: 0,
  pesees: 0,
  seancesAProposer: 0,
};

function convertirExport(accountId: string, brut: unknown): Conversion {
  const octets = new TextEncoder().encode(JSON.stringify(brut)).length;
  if (octets > IMPORT_CARNET.TAILLE_MAX_OCTETS)
    throw new AppError("validation_error", `Export trop volumineux : ${octets} octets, la limite est ${IMPORT_CARNET.TAILLE_MAX_OCTETS}.`);
  return convertir(lireExport(brut), { portee: accountId });
}

export async function apercuImport(accountId: string, brut: unknown): Promise<ApercuImport> {
  const conversion = convertirExport(accountId, brut);
  const [profil, consentement] = await Promise.all([profilRepository.findByAccount(accountId), hasRequiredConsent(accountId)]);
  return { essai: true, rapport: conversion.rapport, reglages: conversion.reglages, prerequis: { profil: profil !== null, consentement } };
}

function existantsApres(rapport: RapportImport, crees: Comptes): Comptes {
  const existants = { ...COMPTES_VIDES };
  for (const table of Object.keys(existants) as (keyof Comptes)[]) existants[table] = rapport.comptes[table] - crees[table];
  return existants;
}

// Refus avant toute écriture : sans consentement aux données de santé, ou sans profil (le carnet n'a ni sexe, ni activité, ni objectif).
export async function importer(accountId: string, brut: unknown, options: OptionsImport): Promise<ResultatImport> {
  if (!(await hasRequiredConsent(accountId))) throw new AppError("forbidden", "Consentement requis");
  const profil = await profilRepository.findByAccount(accountId);
  if (!profil) throw new AppError("conflict", "Profil à remplir d'abord : le carnet n'a ni sexe, ni activité, ni objectif");
  const conversion = convertirExport(accountId, brut);
  const { crees, reglages } = await transactionRepository.dansUneTransaction(async (tx) => {
    const ecrits = { ...(await ecrireEntrainement(tx, accountId, conversion)), ...(await ecrireNutritionEtProposees(tx, accountId, conversion)) };
    return { crees: { ...COMPTES_VIDES, ...ecrits }, reglages: await ecrireReglages(tx, accountId, profil, conversion, options.reprendreCible) };
  });
  return { essai: false, rapport: conversion.rapport, crees, existants: existantsApres(conversion.rapport, crees), reglages };
}

// Point d'entrée de la route : enveloppe validée, puis aperçu ou import.
export async function traiterImport(accountId: string, saisie: unknown, essai: boolean): Promise<ApercuImport | ResultatImport> {
  const { export: brut, reprendreCible } = lire(importCarnetSchema, saisie);
  return essai ? apercuImport(accountId, brut) : importer(accountId, brut, { reprendreCible });
}
