import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StockEcran } from "@/components/stock/StockEcran";
import { comptage, nombreDeProduits } from "@/components/stock/stock-ecran";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";
import { STOCK_EXEMPLE } from "../donnees-semaine";

export const metadata: Metadata = { title: "Vitrine · stock", robots: { index: false, follow: false } };

// Le stock d'aliments : trois catégories, dont un nom très long ; ?vide pour l'état sans produit. Absent en prod.
export default async function VitrineStockPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const vide = "vide" in (await searchParams);
  const groupes = vide ? [] : STOCK_EXEMPLE;
  return (
    <CadreVitrine actif="Repas">
      <div className="grid gap-6 page-etroite">
        <PageHeader title="Stock" description={comptage(nombreDeProduits(groupes))} />
        <StockEcran groupes={groupes} jour="2026-12-09" repasPropose="midi" />
      </div>
    </CadreVitrine>
  );
}
