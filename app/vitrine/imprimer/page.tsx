import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VueImprimer } from "@/components/propositions/VueImprimer";
import { lireFiche } from "@/lib/propositions/fiche";
import { CadreVitrine } from "../CadreVitrine";
import { SEANCE_A_PROPOSER } from "../donnees-propositions";

export const metadata: Metadata = { title: "Vitrine · version imprimable", robots: { index: false, follow: false } };

// La feuille imprimable sur une séance fictive, pour les captures (écran et impression émulée). Absente en prod.
export default function VitrineImprimerPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const fiche = lireFiche(SEANCE_A_PROPOSER);
  if (!fiche) notFound();
  return (
    <CadreVitrine actif="Repères">
      <VueImprimer fiche={fiche} />
    </CadreVitrine>
  );
}
