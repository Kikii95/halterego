// Partage avec public/sw.js (valeurs recopiees la-bas : le service worker n'importe rien).
export const OFFLINE = {
  DB_NAME: "halterego-offline",
  STORE: "writes",
  DB_VERSION: 1,
  SYNC_TAG: "sync-writes",
  // Seules ces routes acceptent un rejeu hors-ligne (idempotentes cote serveur).
  ENDPOINTS: [] as readonly string[],
} as const;
