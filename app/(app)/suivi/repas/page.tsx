import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VueRepas } from "@/components/suivi/VueRepas";
import { isAppError } from "@/core/errors";
import { requireAccountId } from "@/lib/server/current-user";
import { suiviRepas, type SuiviRepasVue } from "@/lib/server/services/suivi.service";

export const metadata: Metadata = { title: "Suivi des repas" };

const RETOUR = "/suivi/repas?periode=mois";

// Un mois illisible ou qui n'a pas commencé : on revient au mois en cours plutôt que d'afficher une erreur.
async function lireSuivi(accountId: string, periode: string | undefined, mois: string | undefined): Promise<SuiviRepasVue> {
  try {
    return await suiviRepas(accountId, periode === "mois" ? { periode: "mois", mois } : { periode: "7j" });
  } catch (erreur) {
    if (isAppError(erreur) && erreur.code === "validation_error") redirect(RETOUR);
    throw erreur;
  }
}

// Les repas sur sept jours (?periode=7j) ou sur un mois (?periode=mois&mois=AAAA-MM).
export default async function SuiviRepasPage({ searchParams }: { searchParams: Promise<{ periode?: string; mois?: string }> }) {
  const accountId = await requireAccountId();
  const { periode, mois } = await searchParams;
  return <VueRepas vue={await lireSuivi(accountId, periode, mois)} />;
}
