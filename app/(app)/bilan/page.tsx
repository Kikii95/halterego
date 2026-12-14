import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BilanSemaine } from "@/components/bilan/BilanSemaine";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { jourCourt } from "@/lib/nutrition";
import { requireAccountId } from "@/lib/server/current-user";
import { getBilan } from "@/lib/server/services/bilan.service";

export const metadata: Metadata = { title: "Bilan" };

// Le bilan du dimanche : tendance, dépense mesurée, nouvelle cible, entraînement. Consultable toute la semaine.
export default async function BilanPage() {
  const accountId = await requireAccountId();
  const vue = await getBilan(accountId);
  if (!vue) redirect("/onboarding/profil");
  return (
    <div className="grid gap-6 cascade">
      <PageHeader
        title="Bilan"
        description={`Semaine finie le ${jourCourt(vue.dimanche)} · données jusqu'à la veille`}
        action={
          <Button asChild variant="outline" size="lg">
            <Link href="/suivi">Suivi détaillé</Link>
          </Button>
        }
      />
      <BilanSemaine vue={vue} />
    </div>
  );
}
