import type { Metadata } from "next";
import { Picto } from "@/components/signature/Picto";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="page-signal">
      <Picto nom="horsLigne" className="size-10 text-craie-2" />
      <h1 className="titre-ecran">Hors ligne</h1>
      <p className="m-0 text-craie-2">
        Cette page a besoin du réseau. Tes données de santé ne sont jamais gardées sur l&apos;appareil.
      </p>
      <p className="m-0 text-craie-2">Reconnecte-toi puis réessaie.</p>
    </main>
  );
}
