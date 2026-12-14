import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListeProgrammes } from "@/components/programme/ListeProgrammes";
import { NavProgramme } from "@/components/programme/NavProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { PROGRAMMES, CATALOGUE } from "@/lib/training";
import { CadreVitrine } from "../../CadreVitrine";

export const metadata: Metadata = { title: "Vitrine · programmes, état vide", robots: { index: false, follow: false } };

export default function VitrineProgrammesVidePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title="Programme" description="Le tien, ou l'un de ceux du code : un seul est suivi à la fois" />
        <NavProgramme actuel="programmes" />
        <ListeProgrammes programmes={PROGRAMMES} exercices={CATALOGUE} actif={null} />
      </div>
    </CadreVitrine>
  );
}
