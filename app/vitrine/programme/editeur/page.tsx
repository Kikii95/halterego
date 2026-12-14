import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditeurProgramme } from "@/components/programme/EditeurProgramme";
import { formeDepuisProgramme } from "@/components/programme/editeur-forme";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../../CadreVitrine";
import { EXERCICES_VITRINE, PROGRAMMES_VITRINE, PROGRAMME_PERSO_VITRINE } from "../../donnees-programme";

export const metadata: Metadata = { title: "Vitrine · éditeur de programme", robots: { index: false, follow: false } };

export default function VitrineEditeurProgrammePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title={PROGRAMME_PERSO_VITRINE.nom} description="Modifier le programme" />
        <EditeurProgramme initial={formeDepuisProgramme(PROGRAMME_PERSO_VITRINE)} exercices={EXERCICES_VITRINE} idsPris={PROGRAMMES_VITRINE.map((p) => p.id)} />
      </div>
    </CadreVitrine>
  );
}
