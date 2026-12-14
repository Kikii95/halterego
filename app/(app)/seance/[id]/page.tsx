import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BilanDetail } from "@/components/seance/BilanFin";
import { PageHeader } from "@/components/shared/PageHeader";
import { SuppressionSeance } from "@/components/seance/SuppressionSeance";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getDetailSeance } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Séance" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DetailSeancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const accountId = await requireAccountId();
  const [detail, timezone] = await Promise.all([getDetailSeance(accountId, id), getAccountTimezone(accountId)]);
  if (!detail) notFound();
  const date = new Date(detail.debutA).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: timezone });
  return (
    <div className="grid gap-6 cascade">
      <PageHeader title={detail.nom} description={`${date} · ${detail.bilan.dureeMin} min`} />
      <BilanDetail bilan={detail.bilan} notes={detail.notes} />
      <div className="seance-detail__actions">
        <Link href={`/seance/${detail.id}/modifier`} className="calcul__bouton avant__lien">Modifier la séance</Link>
        <SuppressionSeance seanceId={detail.id} nom={detail.nom} apres="/seance/historique" />
      </div>
    </div>
  );
}
