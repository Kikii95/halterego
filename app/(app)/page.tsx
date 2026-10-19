import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";

export const metadata: Metadata = { title: "Aujourd'hui" };

// Ecran d'accueil provisoire : le moteur nutrition (phase 2) et les seances (phase 3) le remplissent.
export default function TodayPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Aujourd'hui" description="Ta séance, tes repas et ta pesée du jour." />
      <EmptyState
        title="Le coach se met en place"
        description="Tes objectifs caloriques arrivent avec le calcul de départ, puis les programmes de séance."
      />
    </div>
  );
}
