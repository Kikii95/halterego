import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChoixProgramme } from "@/components/seance/ChoixProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";

export const metadata: Metadata = { title: "Vitrine · programme", robots: { index: false, follow: false } };

export default function VitrineProgrammePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title="Programme" description="Trois séances types, à 10 à 20 séries par muscle et par semaine" />
        <ChoixProgramme actif="full-body-3" />
      </div>
    </CadreVitrine>
  );
}
