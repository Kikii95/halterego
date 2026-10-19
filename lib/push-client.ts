// Helpers navigateur pour l'abonnement web-push. Cote client uniquement.

const BASE64_PAD = 4;

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((BASE64_PAD - (base64.length % BASE64_PAD)) % BASE64_PAD);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function ready(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.ready;
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await ready();
  return reg.pushManager.getSubscription();
}

export async function subscribeBrowser(vapidPublicKey: string): Promise<PushSubscription> {
  const reg = await ready();
  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
  });
}

export async function unsubscribeBrowser(): Promise<string | null> {
  const sub = await currentSubscription();
  if (!sub) return null;
  const { endpoint } = sub;
  await sub.unsubscribe();
  return endpoint;
}

// Traduit les erreurs opaques du navigateur en message actionnable.
export function describePushError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/push service|AbortError|register/i.test(msg)) {
    return "Le service de notifications est injoignable. Certains navigateurs (Brave) ou réseaux le bloquent : essaie Chrome/Edge sur un réseau non filtré, ou installe l'app sur l'écran d'accueil.";
  }
  if (/permission|NotAllowed|denied|refusee/i.test(msg)) {
    return "Notifications refusées. Autorise-les dans les réglages du navigateur, puis réessaie.";
  }
  if (/compatible|unsupported|configurees/i.test(msg)) {
    return msg;
  }
  return msg || "Echec de l'activation des rappels";
}
