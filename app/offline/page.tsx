import type { Metadata } from "next";
import { AnneauMarque, CadranFond } from "@/components/signature/AnneauMarque";
import { Picto } from "@/components/signature/Picto";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

const PART_VIDE = 0.04;

export default function OfflinePage() {
  return (
    <main className="page-signal">
      <CadranFond />
      <div className="page-signal__cadran">
        <AnneauMarque part={PART_VIDE}>
          <Picto nom="horsLigne" />
        </AnneauMarque>
      </div>
      <p className="libelle m-0">Pas de réseau</p>
      <h1 className="titre-ecran">Hors ligne</h1>
      <p className="m-0 text-texte-2">
        Cette page a besoin du réseau. Tes données de santé ne sont jamais gardées sur l&apos;appareil.
      </p>
      <p className="m-0 text-texte-2">Le carnet de séance, lui, tient sans réseau. Reconnecte-toi puis réessaie.</p>
    </main>
  );
}
