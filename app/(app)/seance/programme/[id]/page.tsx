import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditeurProgramme } from "@/components/programme/EditeurProgramme";
import { estPersonnel } from "@/components/programme/editeur-ordre";
import { formeDepuisProgramme } from "@/components/programme/editeur-forme";
import { PageHeader } from "@/components/shared/PageHeader";
import { donneesProgramme } from "../donnees";

export const metadata: Metadata = { title: "Modifier le programme" };

export default async function ModifierProgrammePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { programmes, exercices } = await donneesProgramme();
  const programme = programmes.find((p) => p.id === id);
  if (!programme || !estPersonnel(programme.id)) notFound();
  return (
    <div className="grid gap-6">
      <PageHeader title={programme.nom} description="Modifier le programme" />
      <EditeurProgramme initial={formeDepuisProgramme(programme)} exercices={exercices} idsPris={programmes.map((p) => p.id)} />
    </div>
  );
}
