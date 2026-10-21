import { OFFLINE } from "./constants";
import { allQueued, removeQueued } from "./queue";
import { refusDefinitif } from "./statut";

// Vide la file hors-ligne vers l'API authentifiee, dans l'ordre de saisie. Rejeu idempotent (dedup serveur
// par cle client). Refus definitif → on retire (evite une boucle) ; 401/5xx → on garde et on s'arrete.
async function viderUneFois(): Promise<number> {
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
        redirect: "manual", // une redirection (vers /login) n'est jamais un succes
      });
      if (res.ok && res.type !== "opaqueredirect") {
        await removeQueued(item.id);
        flushed += 1;
      } else if (refusDefinitif(res.status)) {
        await removeQueued(item.id);
      } else {
        break; // une seance doit etre ouverte avant d'etre terminee : on ne saute pas une ecriture
      }
    } catch {
      break; // reseau coupe → on reessaiera plus tard
    }
  }
  return flushed;
}

// Un seul vidage a la fois (sinon deux envois croises peuvent inverser l'ordre) ; une demande arrivee
// pendant le vidage le relance aussitot fini, pour emporter les saisies ajoutees entre-temps.
let enVol: Promise<number> | null = null;
let relancer = false;

export function flushQueue(): Promise<number> {
  if (enVol) {
    relancer = true;
    return enVol;
  }
  enVol = (async () => {
    let total = 0;
    do {
      relancer = false;
      total += await viderUneFois();
    } while (relancer);
    return total;
  })().finally(() => {
    enVol = null;
    if (typeof window !== "undefined") window.dispatchEvent(new Event(OFFLINE.EVENT_VIDAGE));
  });
  return enVol;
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
