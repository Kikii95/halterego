import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfilForm } from "@/components/profil/ProfilForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { CadreVitrine } from "../CadreVitrine";

export const metadata: Metadata = { title: "Vitrine · Calcul de départ", robots: { index: false, follow: false } };

const PROFIL_EXEMPLE = {
  sexe: "homme" as const,
  naissance: "2005-03-12",
  tailleCm: 178,
  poidsKg: 75,
  masseGrassePct: null,
  activite: "moderee" as const,
  objectif: "masse" as const,
  rythmePctSemaine: null,
};

// Écran réel du calcul de départ, prérempli d'un exemple (?vide pour l'état initial). Absent en prod.
export default async function VitrineProfil({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const vide = "vide" in (await searchParams);
  return (
    <CadreVitrine actif="Aujourd'hui">
      <div className="grid gap-6">
        <PageHeader title="Calcul de départ" description="Six réponses, tes cibles et leur calcul" />
        <ProfilForm initial={vide ? null : PROFIL_EXEMPLE} timezone="Europe/Paris" suite="/vitrine/jour" libelleBouton="Enregistrer mes cibles" />
      </div>
    </CadreVitrine>
  );
}
