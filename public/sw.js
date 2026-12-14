// Service worker — cache STATIQUE UNIQUEMENT. Ne met JAMAIS en cache de reponse
// authentifiee, d'API, de RSC ou de donnee de sante (RGPD art. 9).
const CACHE = "halterego-static-v2";
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:png|svg|ico|webp|woff2?|css|js)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET") return; // mutations: reseau direct
  if (url.origin !== self.location.origin) return;

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
        return res;
      })),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  // Tout le reste (API, RSC, donnees authentifiees) : reseau uniquement, jamais de cache.
});

// Rappel (pesee du matin). Rien de sensible ne transite par le payload.
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "HaltèrEgo", {
      body: data.body || "Pesée du matin ?",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: data.url || "/" },
    }),
  );
});

async function openTarget(target) {
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const existing = all.find((c) => "focus" in c);
  if (existing) {
    await existing.focus();
    if ("navigate" in existing) await existing.navigate(target).catch(() => {});
    return;
  }
  await self.clients.openWindow(target);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openTarget(event.notification.data?.url || "/"));
});

// Synchro d'arriere-plan de la file d'ecriture hors-ligne. Valeurs recopiees de
// lib/offline/constants.ts (le service worker n'importe rien).
const OFFLINE_DB = "halterego-offline";
const OFFLINE_STORE = "writes";
const SYNC_TAG = "sync-writes";
const REPLAY_ENDPOINTS = ["/api/seance/serie", "/api/seance/serie/supprimer", "/api/seance/terminer", "/api/seance/notes"];

function offlineDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(OFFLINE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(OFFLINE_STORE)) {
        db.createObjectStore(OFFLINE_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbReq(request) {
  return new Promise((resolve) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  });
}

// Recopie de lib/offline/statut.ts : 401, 408, 429 et 5xx = on reessaiera ; autre 4xx = refus definitif.
function refusDefinitif(status) {
  return status >= 400 && status < 500 && status !== 401 && status !== 408 && status !== 429;
}

async function flushWrites() {
  let db;
  try {
    db = await offlineDb();
  } catch (_e) {
    return;
  }
  const all = (await idbReq(db.transaction(OFFLINE_STORE, "readonly").objectStore(OFFLINE_STORE).getAll())) || [];
  for (const item of all) {
    if (item.id == null || !REPLAY_ENDPOINTS.includes(item.endpoint)) continue;
    try {
      const res = await fetch(item.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(item.input),
        redirect: "manual", // une redirection (vers /login) n'est jamais un succes
      });
      if ((res.ok && res.type !== "opaqueredirect") || refusDefinitif(res.status)) {
        await idbReq(db.transaction(OFFLINE_STORE, "readwrite").objectStore(OFFLINE_STORE).delete(item.id));
      } else {
        break; // on rejoue dans l'ordre : pas d'ecriture sautee
      }
    } catch (_e) {
      break; // reseau coupe → on reessaiera
    }
  }
}

self.addEventListener("sync", (event) => {
  if (event.tag === SYNC_TAG) event.waitUntil(flushWrites());
});
