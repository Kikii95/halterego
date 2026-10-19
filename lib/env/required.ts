// Validation fail-fast des variables requises au boot.
// En local, DATABASE_URL a un repli ; en production l'absence interrompt le demarrage.

const REQUIRED_IN_PRODUCTION = ["DATABASE_URL", "AUTH_SECRET"] as const;

export function assertRequiredEnv(): void {
  const missing = REQUIRED_IN_PRODUCTION.filter((name) => {
    const value = process.env[name];
    return !value || value.length === 0;
  });
  if (missing.length === 0) return;

  const message = `Variables requises manquantes : ${missing.join(", ")}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`[boot] ${message} — demarrage interrompu (fail-closed).`);
  }
  console.warn(`[boot] ${message} — tolere en dev (repli local).`);
}
