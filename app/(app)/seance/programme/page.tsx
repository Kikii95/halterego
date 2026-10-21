import type { Metadata } from "next";
import { ChoixProgramme } from "@/components/seance/ChoixProgramme";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireAccountId } from "@/lib/server/current-user";
import { getProgrammeActif } from "@/lib/server/services/seance.service";

export const metadata: Metadata = { title: "Programme" };

export default async function ProgrammePage() {
  const accountId = await requireAccountId();
  const actif = await getProgrammeActif(accountId);
  return (
    <div className="grid gap-6">
      <PageHeader title="Programme" description="Trois séances types, à 10 à 20 séries par muscle et par semaine" />
      <ChoixProgramme actif={actif} />
    </div>
  );
}
