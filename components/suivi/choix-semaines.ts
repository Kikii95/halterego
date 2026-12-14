import { SUIVI_ECRAN } from "@/core/constants";

// ?semaines= ne retient que les durées proposées ; toute autre valeur redonne les huit semaines.
export function semainesDemandees(brut: string | undefined): number {
  const n = Number(brut);
  return SUIVI_ECRAN.SEMAINES_CHOIX.find((choix) => choix === n) ?? SUIVI_ECRAN.SEMAINES_CHOIX[0];
}
