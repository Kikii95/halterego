import type { Metadata } from "next";
import { EditeurProgramme } from "@/components/programme/EditeurProgramme";
import { programmeNeuf } from "@/components/programme/editeur-forme";
import { PageHeader } from "@/components/shared/PageHeader";
import { donneesProgramme } from "../donnees";

export const metadata: Metadata = { title: "Nouveau programme" };

export default async function NouveauProgrammePage() {
  const { programmes, exercices } = await donneesProgramme();
  return (
    <div className="grid gap-6">
      <PageHeader title="Nouveau programme" description="Des journées, et dans chacune ses exercices dans l'ordre" />
      <EditeurProgramme initial={programmeNeuf()} exercices={exercices} idsPris={programmes.map((p) => p.id)} />
    </div>
  );
}
