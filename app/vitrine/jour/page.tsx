import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { JaugesMacros } from "@/components/signature/JaugesMacros";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { CadreVitrine } from "../CadreVitrine";
import { CALCUL_EXEMPLE as C, MACROS_EXEMPLE } from "../donnees";

export const metadata: Metadata = { title: "Vitrine · Aujourd'hui", robots: { index: false, follow: false } };

// Maquette codée de l'écran Aujourd'hui (handoff), données d'exemple. Absente en prod.
export default function VitrineJour() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <CadreVitrine actif="Aujourd'hui">
      <div className="grid gap-6 cascade lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-6">
          <PageHeader title="Aujourd'hui" description="Mardi 20 octobre" />
          <CalculDeplie valeur={<>{C.valeur} <span className="unite">kcal restantes</span></>} lignes={[...C.lignes]} source={C.source} ouvert />
        </div>
        <div className="grid gap-6">
          <section className="surface grid gap-4 p-5" data-lueur>
            <span className="libelle">Macros du jour</span>
            <JaugesMacros apports={[...MACROS_EXEMPLE]} />
          </section>
          <section className="surface grid gap-3 p-5" data-lueur>
            <span className="libelle">Séance du jour</span>
            <p className="m-0 text-xl font-semibold tracking-tight">Séance B · haut du corps</p>
            <p className="m-0 text-texte-2">5 exercices · environ 55 min</p>
            <Button className="justify-self-start">Commencer</Button>
          </section>
        </div>
      </div>
    </CadreVitrine>
  );
}
