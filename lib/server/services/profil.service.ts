import { PROFIL } from "@/core/constants";
import { AppError } from "@/core/errors";
import type { ProfilRecord } from "@/db/schema";
import { ageAu, jourCalendaire, type Cibles } from "@/lib/nutrition";
import { profilSchema } from "@/lib/validation/profil";
import { getAccountTimezone } from "../current-user";
import { bilanRepository } from "../repositories/bilan.repo";
import { profilRepository } from "../repositories/profil.repo";
import { ciblesActives } from "./cibles.service";

// Profil de départ et cibles du jour. Le calcul vit dans lib/nutrition (pur) ; ici on lit, valide, enregistre.

export async function getProfil(accountId: string): Promise<ProfilRecord | null> {
  return profilRepository.findByAccount(accountId);
}

export async function enregistrerProfil(accountId: string, saisie: unknown): Promise<void> {
  const parsed = profilSchema.safeParse(saisie);
  if (!parsed.success) throw new AppError("validation_error", parsed.error.issues[0]?.message ?? "Profil invalide");
  const timezone = await getAccountTimezone(accountId);
  const age = ageAu(parsed.data.naissance, jourCalendaire(timezone));
  if (age < PROFIL.AGE_MIN || age > PROFIL.AGE_MAX) {
    throw new AppError("validation_error", `Âge accepté : de ${PROFIL.AGE_MIN} à ${PROFIL.AGE_MAX} ans`);
  }
  await profilRepository.upsert({ accountId, ...parsed.data });
}

export interface CiblesDuJour {
  profil: ProfilRecord;
  cibles: Cibles;
}

export async function getCiblesDuJour(accountId: string): Promise<CiblesDuJour | null> {
  const jour = jourCalendaire(await getAccountTimezone(accountId));
  const [p, bilan] = await Promise.all([profilRepository.findByAccount(accountId), bilanRepository.bilanEnVigueur(accountId, jour)]);
  if (!p) return null;
  return { profil: p, cibles: ciblesActives(p, jour, bilan) };
}
