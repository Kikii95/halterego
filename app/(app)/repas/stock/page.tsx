import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { StockEcran } from "@/components/stock/StockEcran";
import { comptage, nombreDeProduits } from "@/components/stock/stock-ecran";
import { requireAccountId } from "@/lib/server/current-user";
import { contexteRepasDuJour, listerStockParCategorie } from "@/lib/server/services/stock.service";

export const metadata: Metadata = { title: "Stock" };

// Le stock d'aliments : ce qu'il y a dans les placards, par catégorie, et le geste « en faire un repas ».
export default async function StockPage() {
  const accountId = await requireAccountId();
  const [groupes, contexte] = await Promise.all([listerStockParCategorie(accountId), contexteRepasDuJour(accountId)]);
  return (
    <div className="grid gap-6 cascade page-etroite">
      <PageHeader
        title="Stock"
        description={comptage(nombreDeProduits(groupes))}
        action={
          <Button asChild variant="outline" size="lg">
            <Link href="/repas">
              <Picto nom="chevron" className="rotate-180" /> Repas
            </Link>
          </Button>
        }
      />
      <StockEcran groupes={groupes} jour={contexte.jour} repasPropose={contexte.repasPropose} />
    </div>
  );
}
