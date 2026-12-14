import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReglageCible } from "@/components/profil/ReglageCible";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";
import { CIBLE_CALCULEE_KCAL, REGLAGE_CALCULE, REGLAGE_MANUEL } from "../donnees-semaine";

export const metadata: Metadata = { title: "Vitrine · réglage de la cible", robots: { index: false, follow: false } };

// Le réglage de la cible calorique : calculée par défaut, ou ?reglee pour la cible réglée à la main. Absent en prod.
export default async function VitrineCiblePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const reglee = "reglee" in (await searchParams);
  return (
    <CadreVitrine actif="Aujourd'hui">
      <div className="grid gap-6 page-etroite">
        <PageHeader title="Profil" description="Ce qui fixe tes cibles" />
        <ReglageCible reglage={reglee ? REGLAGE_MANUEL : REGLAGE_CALCULE} cibleCalculeeKcal={CIBLE_CALCULEE_KCAL} />
      </div>
    </CadreVitrine>
  );
}
