import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ModifierSeance } from "@/components/seance/ModifierSeance";
import { requireAccountId } from "@/lib/server/current-user";
import { getEditionSeance } from "@/lib/server/services/seance-edition.service";

export const metadata: Metadata = { title: "Modifier la séance" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ModifierSeancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const edition = await getEditionSeance(await requireAccountId(), id);
  if (!edition) notFound();
  const retour = `/seance/${id}`;
  // Sa journée n'existe plus dans le programme : rien à lister, le détail reste en lecture.
  if (edition.exercices.length === 0) redirect(retour);
  return (
    <div className="grid gap-4 cascade">
      <p className="libelle m-0" role="note">Rattrapage · {edition.nom}</p>
      <ModifierSeance
        seanceId={id}
        debutA={edition.debutA}
        plan={{ exercices: edition.exercices, premierEnPlus: edition.premierEnPlus, catalogue: edition.catalogue }}
        series={edition.series}
        notes={edition.notes ?? ""}
        retour={retour}
      />
    </div>
  );
}
