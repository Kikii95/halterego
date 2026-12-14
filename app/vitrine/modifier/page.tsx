import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModifierSeance } from "@/components/seance/ModifierSeance";
import { PageHeader } from "@/components/shared/PageHeader";
import { planJour, programme } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { CadreVitrine } from "../CadreVitrine";
import { HISTORIQUE_EXEMPLE } from "../donnees";

export const metadata: Metadata = { title: "Vitrine · modifier une séance", robots: { index: false, follow: false } };

const FAITE_A = "2026-12-10T18:00:00.000Z";

// L'écran de modification d'une séance passée sur un exemple : deux exercices avec séries, les autres sans (à ajouter).
// Les gestes appellent le vrai serveur : sans session, l'écran affiche l'erreur et ne change rien.
export default function VitrineModifierPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const jour = programme("full-body-3")?.jours[0];
  if (!jour) notFound();
  const exercices = planJour(jour, HISTORIQUE_EXEMPLE, {});
  const serie = (position: number, numero: number, chargeKg: number, reps: number): SerieCarnet => ({
    id: `exemple-${position}-${numero}`,
    exerciceId: exercices[position]?.exerciceId ?? "",
    position,
    numero,
    chargeKg,
    reps,
    faiteA: FAITE_A,
  });
  const series = [serie(0, 1, 80, 8), serie(0, 2, 80, 7), serie(1, 1, 60, 10)];
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-6 cascade">
        <PageHeader title="Modifier la séance" description={jour.nom} />
        <ModifierSeance seanceId="exemple" exercices={exercices} series={series} notes="Épaule droite un peu gênée au développé." retour="/vitrine/carnet" />
      </div>
    </CadreVitrine>
  );
}
