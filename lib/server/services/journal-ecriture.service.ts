import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { JOURNAL, REPAS_LIBRE } from "@/core/constants";
import { AppError } from "@/core/errors";
import { decalerJour } from "@/lib/foods";
import { jourCalendaire } from "@/lib/nutrition";
import {
  ajoutLigneSchema,
  ajoutRepasLibreSchema,
  modifierRepasLibreSchema,
  copierHierSchema,
  favoriSchema,
  ligneIdSchema,
  peseeSchema,
  quantiteLigneSchema,
} from "@/lib/validation/journal";
import { journalRepository } from "../repositories/journal.repo";
import { fuseauDuCompte } from "./fuseau";
import { resoudreAliment } from "./aliments.service";

// Écritures du journal. Chaque saisie est validée, datée dans la fenêtre autorisée et rattachée au compte.

function lire<S extends z.ZodType>(schema: S, saisie: unknown): z.infer<S> {
  const parsed = schema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  return parsed.data;
}

async function verifierJour(accountId: string, jour: string, maintenant: Date): Promise<void> {
  const aujourdHui = jourCalendaire(await fuseauDuCompte(accountId), maintenant);
  if (jour > aujourdHui) throw new AppError("validation_error", "Pas de saisie pour un jour à venir");
  if (jour < decalerJour(aujourdHui, -JOURNAL.JOURS_PASSES_MAX)) {
    throw new AppError("validation_error", `Saisie possible sur les ${JOURNAL.JOURS_PASSES_MAX} derniers jours`);
  }
}

async function ligneDuCompte(id: string, accountId: string) {
  const ligne = await journalRepository.findLigne(id);
  if (!ligne) throw new AppError("not_found", "Ligne introuvable");
  if (ligne.accountId !== accountId) throw new AppError("forbidden", "Ligne d'un autre compte");
  return ligne;
}

export async function ajouterLigne(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const { id, jour, repas, source, ref, quantiteG } = lire(ajoutLigneSchema, saisie);
  await verifierJour(accountId, jour, maintenant);
  const a = await resoudreAliment(accountId, source, ref);
  await journalRepository.ajouterLignes([
    { id, accountId, jour, repas, source, ref, nom: a.nom, quantiteG, kcal: a.kcal, proteines: a.proteines, glucides: a.glucides, lipides: a.lipides },
  ]);
}

// Rejeu d'une clé du connecteur : la ligne prend l'état de la dernière saisie (jour, créneau, aliment, quantité).
// Le même aliment reste figé tel qu'à la première saisie ; un autre aliment est résolu de nouveau.
export async function remplacerLigne(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const { id, jour, repas, source, ref, quantiteG } = lire(ajoutLigneSchema, saisie);
  await verifierJour(accountId, jour, maintenant);
  const existante = await ligneDuCompte(id, accountId);
  const a = existante.source === source && existante.ref === ref ? existante : await resoudreAliment(accountId, source, ref);
  const { nom, kcal, proteines, glucides, lipides } = a;
  await journalRepository.remplacerLigne(id, accountId, { jour, repas, source, ref, nom, quantiteG, kcal, proteines, glucides, lipides });
}

// Repas libre : un nom, des kcal et des protéines (100 g d'eux-mêmes). Glucides et lipides facultatifs (absents = inconnus, comptés « au moins »).
export async function ajouterRepasLibre(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const repas = lire(ajoutRepasLibreSchema, saisie);
  await verifierJour(accountId, repas.jour, maintenant);
  await journalRepository.ajouterRepasLibre({ ...repas, accountId });
}

// Rejeu d'une clé du connecteur pour un repas libre : jour, créneau, nom, kcal et protéines suivent la dernière saisie.
export async function remplacerRepasLibre(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const { id, jour, repas, nom, kcal, proteines, glucides, lipides } = lire(ajoutRepasLibreSchema, saisie);
  await verifierJour(accountId, jour, maintenant);
  const existante = await ligneDuCompte(id, accountId);
  if (existante.source !== REPAS_LIBRE.SOURCE) throw new AppError("validation_error", "Seul un repas libre se remplace ainsi");
  const fixe = { source: REPAS_LIBRE.SOURCE, ref: REPAS_LIBRE.REF, quantiteG: REPAS_LIBRE.QUANTITE_CONVENTION_G };
  await journalRepository.remplacerLigne(id, accountId, { jour, repas, nom, kcal, proteines, glucides, lipides, ...fixe });
}

// Nom, kcal, protéines, glucides, lipides et créneau : jamais la quantité. Refuse une ligne qui n'est pas un repas libre.
export async function modifierRepasLibre(accountId: string, saisie: unknown): Promise<void> {
  const { id, ...champs } = lire(modifierRepasLibreSchema, saisie);
  const ligne = await ligneDuCompte(id, accountId);
  if (ligne.source !== REPAS_LIBRE.SOURCE) throw new AppError("validation_error", "Seul un repas libre se modifie ainsi");
  if (!(await journalRepository.modifierLibre(id, accountId, champs))) throw new AppError("not_found", "Ligne introuvable");
}

export async function modifierQuantite(accountId: string, saisie: unknown): Promise<void> {
  const { id, quantiteG } = lire(quantiteLigneSchema, saisie);
  await ligneDuCompte(id, accountId);
  await journalRepository.modifierQuantite(id, accountId, quantiteG);
}

export async function supprimerLigne(accountId: string, saisie: unknown): Promise<void> {
  const { id } = lire(ligneIdSchema, saisie);
  await ligneDuCompte(id, accountId);
  await journalRepository.supprimerLigne(id, accountId);
}

// Recopie les repas d'hier (un seul, ou tous) dans les repas encore vides du jour : un double tap ne double rien.
export async function copierHier(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<number> {
  const { jour, repas } = lire(copierHierSchema, saisie);
  await verifierJour(accountId, jour, maintenant);
  const [hier, deja] = await Promise.all([
    journalRepository.lignesDuJour(accountId, decalerJour(jour, -1)),
    journalRepository.lignesDuJour(accountId, jour),
  ]);
  const remplis = new Set(deja.map((l) => l.repas));
  const aCopier = hier.filter((l) => (repas == null || l.repas === repas) && !remplis.has(l.repas));
  await journalRepository.ajouterLignes(
    aCopier.map(({ id: _id, createdAt: _c, ...l }) => ({ ...l, id: randomUUID(), jour })),
  );
  return aCopier.length;
}

// Ajoute ou retire des favoris ; renvoie le nouvel état.
export async function basculerFavori(accountId: string, saisie: unknown): Promise<boolean> {
  const { source, ref } = lire(favoriSchema, saisie);
  if (await journalRepository.retirerFavori(accountId, source, ref)) return false;
  const a = await resoudreAliment(accountId, source, ref);
  await journalRepository.ajouterFavori({
    accountId,
    source,
    ref,
    nom: a.nom,
    detail: a.detail,
    portionG: a.portionG,
    kcal: a.kcal,
    proteines: a.proteines,
    glucides: a.glucides,
    lipides: a.lipides,
  });
  return true;
}

export async function enregistrerPesee(accountId: string, saisie: unknown, maintenant: Date = new Date()): Promise<void> {
  const { jour, poidsKg } = lire(peseeSchema, saisie);
  await verifierJour(accountId, jour, maintenant);
  await journalRepository.enregistrerPesee(accountId, jour, poidsKg);
}
