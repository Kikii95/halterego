import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApercuCibles } from "@/components/profil/ApercuCibles";
import { SeanceDuJour } from "@/components/seance/SeanceDuJour";
import { PageHeader } from "@/components/shared/PageHeader";
import { LIBELLE_OBJECTIF } from "@/lib/nutrition";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getCiblesDuJour } from "@/lib/server/services/profil.service";
import { getEtatSeance } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Aujourd'hui" };

// Aujourd'hui : les cibles du jour et leur calcul, puis la séance du jour. Le journal des repas (P4) en déduira le restant.
export default async function TodayPage() {
  const accountId = await requireAccountId();
  const [jour, timezone, seance] = await Promise.all([
    getCiblesDuJour(accountId),
    getAccountTimezone(accountId),
    getEtatSeance(accountId),
  ]);
  if (!jour) redirect("/onboarding/profil");
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: timezone });
  return (
    <div className="grid gap-6 cascade">
      <PageHeader
        title="Aujourd'hui"
        description={`${date} · ${LIBELLE_OBJECTIF[jour.profil.objectif].nom}`}
        action={
          <Link href="/profil" className="calcul__bouton">
            Profil
          </Link>
        }
      />
      <ApercuCibles cibles={jour.cibles} />
      <SeanceDuJour etat={seance} />
    </div>
  );
}
