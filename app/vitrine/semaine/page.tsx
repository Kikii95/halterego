import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BandeSemaine } from "@/components/seance/BandeSemaine";
import { Planning, PlanningVide } from "@/components/seance/Planning";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";
import { AUJOURDHUI_SEMAINE, JOURNEES_SEMAINE, PROGRAMME_SEMAINE, bandeSemaine } from "../donnees-semaine";

export const metadata: Metadata = { title: "Vitrine · semaine et planning", robots: { index: false, follow: false } };

// La bande de la semaine (faite, en cours, manquée, prévue, repos) puis le planning ; ?vide pour le planning sans programme.
export default async function VitrineSemainePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const vide = "vide" in (await searchParams);
  const bande = bandeSemaine();
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6">
        <PageHeader title="Semaine" description="La bande du carnet et le planning du profil" />
        <BandeSemaine bande={bande} programmeId={PROGRAMME_SEMAINE.id} journees={JOURNEES_SEMAINE} aujourdHui={AUJOURDHUI_SEMAINE} jourAffiche={AUJOURDHUI_SEMAINE} />
        {vide ? <PlanningVide /> : <Planning programmeId={PROGRAMME_SEMAINE.id} programmeNom={PROGRAMME_SEMAINE.nom} journees={JOURNEES_SEMAINE} bande={bande} />}
      </div>
    </CadreVitrine>
  );
}
