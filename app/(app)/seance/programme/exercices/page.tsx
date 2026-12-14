import type { Metadata } from "next";
import { ListeExercices } from "@/components/programme/ListeExercices";
import { NavProgramme } from "@/components/programme/NavProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { donneesProgramme } from "../donnees";

export const metadata: Metadata = { title: "Mes exercices" };

export default async function ExercicesPage() {
  const { programmes, exercices } = await donneesProgramme();
  return (
    <div className="grid gap-6">
      <PageHeader title="Mes exercices" description="Ceux que le catalogue n'a pas : pour tes programmes" />
      <NavProgramme actuel="exercices" />
      <ListeExercices exercices={exercices} programmes={programmes} />
    </div>
  );
}
