import type { Metadata } from "next";
import Link from "next/link";
import { ImportCarnet } from "@/components/import/ImportCarnet";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = { title: "Importer le carnet" };

export default function ImportCarnetPage() {
  return (
    <div className="grid gap-6 cascade">
      <PageHeader title="Importer le carnet" description="Séances, repas, pesées, programmes et stock du carnet muscu : un seul passage, rejouable sans doublon." />
      <ImportCarnet />
      <p className="m-0 text-sm text-texte-2">
        <Link href="/settings" className="underline decoration-texte-3 underline-offset-4 hover:decoration-signal">Retour aux réglages</Link>
      </p>
    </div>
  );
}
