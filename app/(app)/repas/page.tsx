import type { Metadata } from "next";
import Link from "next/link";
import { libelleJour, NavJour } from "@/components/repas/NavJour";
import { JournalRepas } from "@/components/repas/JournalRepas";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { requireAccountId } from "@/lib/server/current-user";
import { resoudreAliment } from "@/lib/server/services/aliments.service";
import { getJournee } from "@/lib/server/services/journal.service";
import type { Aliment, SourceAliment } from "@/lib/foods";

const SOURCES: readonly SourceAliment[] = ["ciqual", "off", "perso"];
const estSource = (s: string | undefined): s is SourceAliment => SOURCES.some((x) => x === s);

// ?aliment=source:ref ouvre directement le dosage (retour de la création d'un aliment).
async function alimentDemande(accountId: string, cle: string | undefined): Promise<Aliment | null> {
  const [source, ref] = cle?.split(":") ?? [];
  if (!estSource(source) || !ref) return null;
  return resoudreAliment(accountId, source, ref).catch(() => null);
}

export const metadata: Metadata = { title: "Repas" };

// Le journal des repas d'une journée (aujourd'hui par défaut, ?jour=AAAA-MM-JJ pour revenir sur un oubli).
export default async function RepasPage({ searchParams }: { searchParams: Promise<{ jour?: string; aliment?: string }> }) {
  const accountId = await requireAccountId();
  const { jour, aliment } = await searchParams;
  const [journee, initial] = await Promise.all([getJournee(accountId, jour), alimentDemande(accountId, aliment)]);
  return (
    <div className="grid gap-6 cascade">
      <PageHeader
        title="Repas"
        description={libelleJour(journee.jour, journee.aujourdHui)}
        action={
          <div className="entete-ecran__gestes">
            <Button asChild variant="outline" size="lg">
              <Link href="/repas/stock">Stock</Link>
            </Button>
            <NavJour precedent={journee.precedent} suivant={journee.suivant} />
          </div>
        }
      />
      <JournalRepas key={journee.jour} journee={journee} alimentInitial={initial} />
    </div>
  );
}
