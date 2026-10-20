import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CadreVitrine } from "./CadreVitrine";
import { SeanceRepos } from "./SeanceRepos";

export const metadata: Metadata = { title: "Vitrine", robots: { index: false, follow: false } };

// Maquette codée de l'écran signature (DA + handoff), pour les captures et la session d'essai. Absente en prod.
export default function VitrinePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Séance">
      <SeanceRepos />
    </CadreVitrine>
  );
}
