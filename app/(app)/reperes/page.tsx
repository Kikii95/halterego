import type { Metadata } from "next";
import { EcranEtudes } from "@/components/etudes/EcranEtudes";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireAccountId } from "@/lib/server/current-user";
import { getContexteEtudes } from "@/lib/server/services/etudes.service";

export const metadata: Metadata = { title: "Repères" };

// Le dossier d'études : ce que disent les travaux publiés, la règle des fourchettes, puis « Pour toi » avec les valeurs
// calculées de ton compte. Les sections se lisent sans le compte ; seuls les « Pour toi » en dépendent.
export default async function ReperesPage() {
  const contexte = await getContexteEtudes(await requireAccountId());
  return (
    <div className="grid gap-6 cascade">
      <PageHeader title="Repères" description="Ce que disent les études · ta règle des fourchettes" />
      <EcranEtudes contexte={contexte} />
    </div>
  );
}
