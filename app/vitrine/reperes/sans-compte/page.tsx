import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EcranEtudes } from "@/components/etudes/EcranEtudes";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../../CadreVitrine";

export const metadata: Metadata = { title: "Vitrine · repères sans profil", robots: { index: false, follow: false } };

export default function VitrineReperesSansComptePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Réglages">
      <div className="grid gap-6">
        <PageHeader title="Repères" description="Ce que disent les études · ta règle des fourchettes" />
        <EcranEtudes contexte={null} />
      </div>
    </CadreVitrine>
  );
}
