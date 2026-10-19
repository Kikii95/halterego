import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6 text-center">
      <div className="max-w-sm space-y-4">
        <WifiOff className="mx-auto size-12 text-primary" aria-hidden />
        <h1 className="text-xl font-semibold">Tu es hors ligne</h1>
        <p className="text-sm text-muted-foreground">
          Cette page a besoin du réseau. Tes données ne sont jamais mises en cache sur cet appareil.
        </p>
        <p className="text-sm text-muted-foreground">Reconnecte-toi puis réessaie.</p>
      </div>
    </main>
  );
}
