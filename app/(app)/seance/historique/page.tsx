import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SuppressionSeance } from "@/components/seance/SuppressionSeance";
import { decalerJour, jourCalendaire, nombre } from "@/lib/nutrition";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getHistorique } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Historique" };

export default async function HistoriquePage() {
  const accountId = await requireAccountId();
  const [seances, timezone] = await Promise.all([getHistorique(accountId), getAccountTimezone(accountId)]);
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: timezone });
  // Le choix de la date vit sur l'écran de séance : on y arrive la veille, jour passé, date modifiable.
  const hier = decalerJour(jourCalendaire(timezone), -1);
  const tonnageMax = Math.max(1, ...seances.map((s) => s.tonnageKg));
  return (
    <div className="grid gap-6 cascade">
      <PageHeader title="Historique" description={`${seances.length} séance${seances.length > 1 ? "s" : ""}`} />
      <Link href={`/seance?date=${hier}`} className="calcul__bouton avant__lien historique__ajout">Ajouter une séance passée</Link>
      {seances.length === 0 ? (
        <EmptyState title="Aucune séance notée" description="Ta première séance apparaîtra ici, avec ses charges et ses records." action={<Link href="/seance" className="calcul__bouton avant__lien">Commencer une séance</Link>} />
      ) : (
        <ol className="surface historique">
          {seances.map((s, i) => (
            <li key={s.id} className="historique__item">
              <Link href={`/seance/${s.id}`} className="historique__ligne">
                <span className="libelle">{date(s.debutA)}</span>
                <span className="historique__nom">
                  {s.nom}
                  {s.supersets > 0 ? <span className="historique__marque libelle">{s.supersets} superset{s.supersets > 1 ? "s" : ""}</span> : null}
                </span>
                <span className="trace historique__trace" aria-hidden style={{ "--part": s.tonnageKg / tonnageMax, "--i": i } as React.CSSProperties}>
                  <span className="trace__part" />
                </span>
                <span className="chiffre historique__chiffres">
                  {s.dureeMin} min · {s.nbSeries} séries · {nombre(s.tonnageKg)} kg
                </span>
                {s.notes ? <span className="historique__note">Note : {s.notes}</span> : null}
              </Link>
              <SuppressionSeance seanceId={s.id} nom={`${s.nom}, ${date(s.debutA)}`} compact />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
