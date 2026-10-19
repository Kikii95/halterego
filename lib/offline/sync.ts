import { OFFLINE } from "./constants";
import { allQueued, removeQueued } from "./queue";

// Vide la file hors-ligne vers l'API authentifiee. Rejeu idempotent (dedup serveur par cle
// client). 400 = saisie invalide → on retire (evite une boucle) ; 401/5xx = on garde.
export async function flushQueue(): Promise<number> {
  if (typeof navigator === "undefined" || !navigator.onLine) return 0;
  const items = await allQueued();
  let flushed = 0;
  for (const item of items) {
    if (item.id == null) continue;
    if (!OFFLINE.ENDPOINTS.includes(item.endpoint)) {
      await removeQueued(item.id);
      continue;
    }
    try {
      const res = await fetch(item.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(item.input),
      });
      if (res.ok) {
        await removeQueued(item.id);
        flushed += 1;
      } else if (res.status === 400) {
        await removeQueued(item.id);
      }
    } catch {
      break; // reseau coupe → on reessaiera plus tard
    }
  }
  return flushed;
}

type SyncRegistration = ServiceWorkerRegistration & {
  sync?: { register: (tag: string) => Promise<void> };
};

// Demande une synchro d'arriere-plan (Chrome/Android). iOS ne supporte pas → le flush client
// (au retour en ligne / visibilite) prend le relais.
export async function requestBackgroundSync(): Promise<void> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  try {
    const reg = (await navigator.serviceWorker.ready) as SyncRegistration;
    await reg.sync?.register(OFFLINE.SYNC_TAG);
  } catch {
    // non supporte → no-op
  }
}
