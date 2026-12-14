// Reglages derives de l'environnement (lus une fois, typed). Server-only.

export const LOCAL_DSN = "postgresql://dev:devpass123@localhost:5432/halterego";

export const settings = {
  isProduction: process.env.NODE_ENV === "production",
  isVercel: Boolean(process.env.VERCEL),
  databaseUrl: process.env.DATABASE_URL ?? LOCAL_DSN,
  authSecret: process.env.AUTH_SECRET ?? "",
  // Application mono-utilisateur (ADR-0002) : seule cette adresse peut creer le compte.
  // Lue a la demande (comme le jeton du connecteur) : le compte du connecteur en depend (ADR-0004 § 3).
  get ownerEmail(): string {
    return (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
  },
  vapidPublicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? "",
  vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
  // Connecteur MCP (ADR-0004) : empreinte sha256 du jeton. Vide ou mal formee = connecteur desactive (503).
  // Lue a la demande : la variable n'est pas obligatoire au demarrage.
  get mcpTokenSha256(): string {
    return (process.env.MCP_TOKEN_SHA256 ?? "").trim().toLowerCase();
  },
} as const;

export function isPushConfigured(): boolean {
  return settings.vapidPublicKey.length > 0 && settings.vapidPrivateKey.length > 0;
}
