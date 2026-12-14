import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VueEntrainement } from "@/components/suivi/VueEntrainement";
import { VueProgression } from "@/components/suivi/VueProgression";
import { VueRepas } from "@/components/suivi/VueRepas";
import { CadreVitrine } from "../CadreVitrine";
import { PROGRESSION, SUIVI_REPAS, SUIVI_REPAS_MOIS, SUIVI_SEANCES } from "../donnees-suivi";

export const metadata: Metadata = { title: "Vitrine · suivi", robots: { index: false, follow: false } };

// Les trois vues du suivi sur des données d'exemple : ?vue=entrainement | exercice | repas | mois | vide.
export default async function VitrineSuiviPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { vue } = await searchParams;
  const vides = { ...SUIVI_SEANCES, semaines: SUIVI_SEANCES.semaines.map((s) => ({ ...s, seances: 0, series: 0, tonnage: 0, part: 0 })) };
  return (
    <CadreVitrine actif="Bilan">
      {vue === "exercice" ? <VueProgression exercices={SUIVI_SEANCES.exercices} vue={PROGRESSION} toutVoir={false} /> : null}
      {vue === "repas" ? <VueRepas vue={SUIVI_REPAS} /> : null}
      {vue === "mois" ? <VueRepas vue={SUIVI_REPAS_MOIS} /> : null}
      {vue === "vide" ? <VueRepas vue={{ ...SUIVI_REPAS, moyenne: { ...SUIVI_REPAS.moyenne, joursSaisis: 0 } }} /> : null}
      {vue === "entrainement-vide" ? <VueEntrainement vue={vides} /> : null}
      {vue === undefined || vue === "entrainement" ? <VueEntrainement vue={SUIVI_SEANCES} /> : null}
    </CadreVitrine>
  );
}
