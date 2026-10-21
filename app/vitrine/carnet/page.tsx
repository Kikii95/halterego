import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Carnet } from "@/components/seance/Carnet";
import { dureeEstimeeMin, planJour, programme } from "@/lib/training";
import { CadreVitrine } from "../CadreVitrine";
import { HISTORIQUE_EXEMPLE } from "../donnees";

export const metadata: Metadata = { title: "Vitrine · carnet", robots: { index: false, follow: false } };

// Le vrai carnet sur un historique d'exemple, pour les captures. Les écritures restent dans la file locale.
export default function VitrineCarnetPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const prog = programme("full-body-3");
  const jour = prog?.jours[0];
  if (!prog || !jour) notFound();
  const exercices = planJour(jour, HISTORIQUE_EXEMPLE);
  return (
    <CadreVitrine actif="Séance">
      <Carnet
        init={{ programmeId: prog.id, jourId: jour.id, exercices, enCours: null }}
        titre={jour.nom}
        programmeNom={prog.nom}
        dureeMin={dureeEstimeeMin(exercices)}
      />
    </CadreVitrine>
  );
}
