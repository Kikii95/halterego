import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { nombre } from "@/lib/nutrition";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getHistorique } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Historique" };

export default async function HistoriquePage() {
  const accountId = await requireAccountId();
  const [seances, timezone] = await Promise.all([getHistorique(accountId), getAccountTimezone(accountId)]);
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: timezone });
  const tonnageMax = Math.max(1, ...seances.map((s) => s.tonnageKg));
  return (
    <div className="grid gap-6 cascade">
      <PageHeader title="Historique" description={`${seances.length} séance${seances.length > 1 ? "s" : ""}`} />
      {seances.length === 0 ? (
        <EmptyState title="Aucune séance notée" description="Ta première séance apparaîtra ici, avec ses charges et ses records." />
      ) : (
        <ol className="surface historique">
          {seances.map((s, i) => (
            <li key={s.id}>
              <Link href={`/seance/${s.id}`} className="historique__ligne">
                <span className="libelle">{date(s.debutA)}</span>
                <span className="historique__nom">{s.nom}</span>
                <span className="trace historique__trace" aria-hidden style={{ "--part": s.tonnageKg / tonnageMax, "--i": i } as React.CSSProperties}>
                  <span className="trace__part" />
                </span>
                <span className="chiffre historique__chiffres">
                  {s.dureeMin} min · {s.nbSeries} séries · {nombre(s.tonnageKg)} kg
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
