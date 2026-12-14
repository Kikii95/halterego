import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EcranEtudes } from "@/components/etudes/EcranEtudes";
import { PageHeader } from "@/components/shared/PageHeader";
import { COMPTE_VITRINE } from "../donnees-etudes";
import { CadreVitrine } from "../CadreVitrine";

export const metadata: Metadata = { title: "Vitrine · repères", robots: { index: false, follow: false } };

export default function VitrineReperesPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Réglages">
      <div className="grid gap-6">
        <PageHeader title="Repères" description="Ce que disent les études · ta règle des fourchettes" />
        <EcranEtudes contexte={COMPTE_VITRINE} />
      </div>
    </CadreVitrine>
  );
}
