import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { APP } from "@/core/constants";

export const metadata: Metadata = { title: "Aujourd'hui" };

// Écran d'accueil provisoire : le moteur nutrition (phase 2) et les séances (phase 3) le remplissent.
export default function TodayPage() {
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: APP.DEFAULT_TIMEZONE });
  return (
    <div className="space-y-6">
      <PageHeader title="Aujourd'hui" description={date} />
      <EmptyState
        title="La barre est vide"
        description="Tes cibles caloriques arrivent avec le calcul de départ, puis les programmes de séance."
      />
    </div>
  );
}
