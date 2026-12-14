import { BILAN } from "@/core/constants";
import { decalerJour, jourCalendaire, tendance } from "@/lib/nutrition";
import type { ContexteEtudes } from "@/lib/etudes/types";
import { journalRepository } from "../repositories/journal.repo";
import { fuseauDuCompte } from "./fuseau";
import { getCiblesDuJour } from "./profil.service";

// Ce que l'écran des études montre du compte dans les « Pour toi » : la cible du jour (calculée ou réglée à la main), le
// poids de la tendance (celui du profil tant qu'il n'y a aucune pesée) et la dépense retenue. Rien n'est stocké ici.

export async function getContexteEtudes(accountId: string, maintenant: Date = new Date()): Promise<ContexteEtudes | null> {
  const jour = await getCiblesDuJour(accountId);
  if (!jour) return null;
  const aujourdHui = jourCalendaire(await fuseauDuCompte(accountId), maintenant);
  const pesees = await journalRepository.peseesEntre(accountId, decalerJour(aujourdHui, -(BILAN.COURBE_JOURS + BILAN.CHAUFFE_JOURS)), aujourdHui);
  const derniere = tendance(pesees.map((p) => ({ jour: p.jour, kg: p.poidsKg }))).at(-1);
  const { profil, cibles } = jour;
  return {
    kcal: cibles.kcal,
    kcalReglee: profil.kcalManuelle != null,
    bonusKcal: cibles.bonusKcal,
    depenseKcal: cibles.depense,
    proteinesG: cibles.proteinesG,
    proteinesReglees: profil.proteinesManuellesG != null,
    poidsKg: derniere?.tendanceKg ?? profil.poidsKg,
    poidsOrigine: derniere ? "tendance" : "profil",
  };
}
