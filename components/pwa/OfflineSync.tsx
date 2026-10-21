"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { flushQueue } from "@/lib/offline/sync";

// Vide la file d'ecriture hors-ligne au montage, au retour en ligne, et quand l'onglet
// redevient visible (relais iOS, sans Background Sync). Apres un envoi, la page relit le serveur :
// elle avait ete rendue sans les saisies qui viennent d'arriver. Aucun etat rendu.
export function OfflineSync() {
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    const run = async () => {
      const n = await flushQueue().catch(() => 0);
      if (!alive || n === 0) return;
      toast.success(`${n} saisie${n > 1 ? "s" : ""} synchronisée${n > 1 ? "s" : ""}`);
      router.refresh();
    };
    void run();
    const onOnline = () => void run();
    const onVisible = () => {
      if (document.visibilityState === "visible") void run();
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);
  return null;
}
