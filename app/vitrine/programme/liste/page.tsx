import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListeProgrammes } from "@/components/programme/ListeProgrammes";
import { NavProgramme } from "@/components/programme/NavProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../../CadreVitrine";
import { EXERCICES_VITRINE, PROGRAMMES_VITRINE } from "../../donnees-programme";

export const metadata: Metadata = { title: "Vitrine · programmes", robots: { index: false, follow: false } };

export default function VitrineListeProgrammesPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title="Programme" description="Le tien, ou l'un de ceux du code : un seul est suivi à la fois" />
        <NavProgramme actuel="programmes" />
        <ListeProgrammes programmes={PROGRAMMES_VITRINE} exercices={EXERCICES_VITRINE} actif="perso-haut-bas" />
      </div>
    </CadreVitrine>
  );
}
