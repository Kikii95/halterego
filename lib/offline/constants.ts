// Partage avec public/sw.js (valeurs recopiees la-bas : le service worker n'importe rien).
export const OFFLINE = {
  DB_NAME: "halterego-offline",
  STORE: "writes",
  DB_VERSION: 1,
  SYNC_TAG: "sync-writes",
  // Émis sur window après chaque vidage : les écrans qui comptent les saisies en attente se mettent à jour.
  EVENT_VIDAGE: "halterego:file-videe",
  // Seules ces routes acceptent un rejeu hors-ligne (idempotentes cote serveur).
  ENDPOINTS: ["/api/seance/serie", "/api/seance/serie/supprimer", "/api/seance/terminer", "/api/seance/notes"] as readonly string[],
} as const;
