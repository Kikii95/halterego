import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";
import { RepasLibreVitrine } from "../RepasLibreVitrine";

export const metadata: Metadata = { title: "Vitrine · repas libre", robots: { index: false, follow: false } };

// Le repas libre : ajout, ligne au journal, correction. Absent en prod.
export default function VitrineRepasLibrePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Repas">
      <div className="grid gap-6 page-etroite">
        <PageHeader title="Repas libre" description="Un nom, des kcal, des protéines : sans aliment ni quantité" />
        <RepasLibreVitrine />
      </div>
    </CadreVitrine>
  );
}
