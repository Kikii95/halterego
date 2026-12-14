import type { Metadata } from "next";
import { VueEntrainement } from "@/components/suivi/VueEntrainement";
import { semainesDemandees } from "@/components/suivi/choix-semaines";
import { requireAccountId } from "@/lib/server/current-user";
import { suiviEntrainement } from "@/lib/server/services/suivi.service";

export const metadata: Metadata = { title: "Suivi" };

// Le suivi des séances : la semaine en cours par muscle, puis les semaines passées (?semaines= 8, 26 ou 52).
export default async function SuiviPage({ searchParams }: { searchParams: Promise<{ semaines?: string }> }) {
  const accountId = await requireAccountId();
  const { semaines } = await searchParams;
  return <VueEntrainement vue={await suiviEntrainement(accountId, { semaines: semainesDemandees(semaines) })} />;
}
