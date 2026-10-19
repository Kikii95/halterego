// File d'ecriture hors-ligne (IndexedDB, zero dependance). Contient des saisies en attente
// d'upload (series de seance, pesees) — donnees de l'utilisateur, sur SON appareil, PURGEES au
// wipe/suppression de compte (RGPD art. 17). Meme store ouvert par le service worker.

import { OFFLINE } from "./constants";

export interface QueuedWrite {
  id?: number;
  endpoint: string;
  input: unknown;
  queuedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(OFFLINE.DB_NAME, OFFLINE.DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(OFFLINE.STORE)) {
        db.createObjectStore(OFFLINE.STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const request = run(db.transaction(OFFLINE.STORE, mode).objectStore(OFFLINE.STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

export function enqueueWrite(endpoint: string, input: unknown): Promise<IDBValidKey> {
  const item: QueuedWrite = { endpoint, input, queuedAt: Date.now() };
  return tx("readwrite", (store) => store.add(item));
}

export function allQueued(): Promise<QueuedWrite[]> {
  return tx<QueuedWrite[]>("readonly", (store) => store.getAll());
}

export function removeQueued(id: number): Promise<undefined> {
  return tx("readwrite", (store) => store.delete(id));
}

export function clearQueue(): Promise<undefined> {
  return tx("readwrite", (store) => store.clear());
}
