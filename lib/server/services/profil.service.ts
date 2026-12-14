import type { z } from "zod";
import { PROFIL } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { ProfilRecord } from "@/db/schema";
import { ageAu, jourCalendaire, type CibleDuJour } from "@/lib/nutrition";
import { cibleManuelleSchema, profilSchema, tourBrasSchema } from "@/lib/validation/profil";
import { fuseauDuCompte } from "./fuseau";
import { bilanRepository } from "../repositories/bilan.repo";
import { profilRepository } from "../repositories/profil.repo";
import { cibleDuJourDuCompte } from "./cibles.service";

// Profil de départ et cibles du jour. Le calcul vit dans lib/nutrition (pur) ; ici on lit, valide, enregistre.

export async function getProfil(accountId: string): Promise<ProfilRecord | null> {
  return profilRepository.findByAccount(accountId);
}

export async function enregistrerProfil(accountId: string, saisie: unknown): Promise<void> {
  const parsed = profilSchema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Profil invalide");
  const timezone = await fuseauDuCompte(accountId);
  const age = ageAu(parsed.data.naissance, jourCalendaire(timezone));
  if (age < PROFIL.AGE_MIN || age > PROFIL.AGE_MAX) {
    throw new AppError("validation_error", `Âge accepté : de ${PROFIL.AGE_MIN} à ${PROFIL.AGE_MAX} ans`);
  }
  await profilRepository.upsert({ accountId, ...parsed.data });
}

export interface CiblesDuJour {
  profil: ProfilRecord;
  cibles: CibleDuJour;
}

export async function getCiblesDuJour(accountId: string): Promise<CiblesDuJour | null> {
  const timezone = await fuseauDuCompte(accountId);
  const aujourdHui = jourCalendaire(timezone);
  const [profil, bilan] = await Promise.all([profilRepository.findByAccount(accountId), bilanRepository.bilanEnVigueur(accountId, aujourdHui)]);
  if (!profil) return null;
  return { profil, cibles: await cibleDuJourDuCompte(accountId, aujourdHui, { profil, bilan, timezone, aujourdHui }) };
}

function lire<S extends z.ZodType>(schema: S, saisie: unknown): z.infer<S> {
  const parsed = schema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Saisie invalide");
  return parsed.data;
}

async function reglerOuRefuser(reglage: () => Promise<boolean>): Promise<void> {
  if (!(await reglage())) throw new AppError("not_found", "Profil à remplir d'abord");
}

// Cible à la main : trois valeurs bornées (CIBLE_MANUELLE), null = pas de réglage pour celle-là.
export async function reglerCibleManuelle(accountId: string, saisie: unknown): Promise<void> {
  const cible = lire(cibleManuelleSchema, saisie);
  await reglerOuRefuser(() => profilRepository.reglerCible(accountId, cible));
}

// Action explicite : les trois réglages repartent à null, la cible redevient calculée. Rien d'autre ne le fait.
export async function revenirAuCalcul(accountId: string): Promise<void> {
  await reglerOuRefuser(() => profilRepository.reglerCible(accountId, { kcalManuelle: null, proteinesManuellesG: null, bonusSeanceKcal: null }));
}

export async function reglerTourBras(accountId: string, saisie: unknown): Promise<void> {
  const { tourBrasCm } = lire(tourBrasSchema, saisie);
  await reglerOuRefuser(() => profilRepository.reglerTourBras(accountId, tourBrasCm));
}
