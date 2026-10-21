import type { Metadata } from "next";
import { FormAlimentPerso } from "@/components/repas/FormAlimentPerso";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireAccountId } from "@/lib/server/current-user";

export const metadata: Metadata = { title: "Nouvel aliment" };

// Créer un aliment absent des bases (recette maison, produit introuvable) ; il passe ensuite en tête de tes recherches.
export default async function NouvelAlimentPage({ searchParams }: { searchParams: Promise<{ nom?: string }> }) {
  await requireAccountId();
  const { nom } = await searchParams;
  return (
    <div className="grid gap-6 cascade page-etroite">
      <PageHeader title="Nouvel aliment" description="Rien que pour toi" />
      <FormAlimentPerso nomInitial={nom?.slice(0, 120) ?? ""} />
    </div>
  );
}
