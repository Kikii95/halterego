"use client";

import { useCallback, useEffect, useState } from "react";
import { OFFLINE } from "@/lib/offline/constants";
import { allQueued, enqueueWrite } from "@/lib/offline/queue";
import { flushQueue, requestBackgroundSync } from "@/lib/offline/sync";

// La file d'écriture du carnet : chaque geste y entre d'abord (le téléphone répond aussitôt), puis part vers le serveur.
export function useFileSeance() {
  const [enAttente, setEnAttente] = useState(0);
  const compter = useCallback(async () => setEnAttente((await allQueued().catch(() => [])).length), []);
  const envoyer = useCallback(
    async (endpoint: string, input: unknown) => {
      await enqueueWrite(endpoint, input);
      await compter();
      void requestBackgroundSync();
      await flushQueue().catch(() => 0);
    },
    [compter],
  );
  useEffect(() => {
    void allQueued()
      .then((file) => setEnAttente(file.length))
      .catch(() => {});
    window.addEventListener(OFFLINE.EVENT_VIDAGE, compter);
    return () => window.removeEventListener(OFFLINE.EVENT_VIDAGE, compter);
  }, [compter]);
  return { enAttente, envoyer };
}
