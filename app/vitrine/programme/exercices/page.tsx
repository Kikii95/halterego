import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListeExercices } from "@/components/programme/ListeExercices";
import { NavProgramme } from "@/components/programme/NavProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../../CadreVitrine";
import { CATALOGUE } from "@/lib/training";
import { EXERCICES_VITRINE, PROGRAMMES_VITRINE } from "../../donnees-programme";

export const metadata: Metadata = { title: "Vitrine · exercices personnels", robots: { index: false, follow: false } };

// `?vide` montre l'état sans exercice personnel.
export default async function VitrineExercicesPage({ searchParams }: { searchParams: Promise<{ vide?: string }> }) {
  const { vide } = await searchParams;
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title="Mes exercices" description="Ceux que le catalogue n'a pas : pour tes programmes" />
        <NavProgramme actuel="exercices" />
        <ListeExercices exercices={vide === undefined ? EXERCICES_VITRINE : CATALOGUE} programmes={PROGRAMMES_VITRINE} />
      </div>
    </CadreVitrine>
  );
}
