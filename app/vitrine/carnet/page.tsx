import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Carnet } from "@/components/seance/Carnet";
import { jourCalendaire } from "@/lib/nutrition";
import { dureeEstimeeMin, planJour, programme } from "@/lib/training";
import { CadreVitrine } from "../CadreVitrine";
import { HISTORIQUE_EXEMPLE } from "../donnees";
import { CATALOGUE_PARITE, JOUR_PARITE } from "../donnees-parite";

export const metadata: Metadata = { title: "Vitrine · carnet", robots: { index: false, follow: false } };

// Le vrai carnet sur un historique d'exemple, pour les captures. Les écritures restent dans la file locale.
// `?parite` : la journée qui réunit supersets, variante, case à cocher, zones et exercice en secondes.
export default async function VitrineCarnetPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const parite = "parite" in (await searchParams);
  const prog = programme("full-body-3");
  const jour = parite ? JOUR_PARITE : prog?.jours[0];
  if (!prog || !jour) notFound();
  const exercices = planJour(jour, HISTORIQUE_EXEMPLE, parite ? { catalogue: CATALOGUE_PARITE } : {});
  const aujourdHui = jourCalendaire("Europe/Paris");
  return (
    <CadreVitrine actif="Séance">
      <Carnet
        init={{ programmeId: prog.id, jourId: jour.id, date: aujourdHui, aujourdHui, exercices, enCours: null }}
        titre={jour.nom}
        programmeNom={prog.nom}
        dureeMin={dureeEstimeeMin(exercices)}
      />
    </CadreVitrine>
  );
}
