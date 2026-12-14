import type { Metadata } from "next";
import Link from "next/link";
import { ListeProgrammes } from "@/components/programme/ListeProgrammes";
import { NavProgramme } from "@/components/programme/NavProgramme";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { donneesProgramme } from "./donnees";

export const metadata: Metadata = { title: "Programme" };

export default async function ProgrammePage() {
  const { programmes, exercices, actif } = await donneesProgramme();
  return (
    <div className="grid gap-6">
      <PageHeader
        title="Programme"
        description="Le tien, ou l'un de ceux du code : un seul est suivi à la fois"
        action={<Button asChild size="lg" variant="outline"><Link href="/seance/programme/nouveau">Nouveau programme</Link></Button>}
      />
      <NavProgramme actuel="programmes" />
      <ListeProgrammes programmes={programmes} exercices={exercices} actif={actif} />
    </div>
  );
}
