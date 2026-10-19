// Reglages derives de l'environnement (lus une fois, typed). Server-only.

export const LOCAL_DSN = "postgresql://dev:devpass123@localhost:5432/halterego";

export const settings = {
  isProduction: process.env.NODE_ENV === "production",
  isVercel: Boolean(process.env.VERCEL),
  databaseUrl: process.env.DATABASE_URL ?? LOCAL_DSN,
  authSecret: process.env.AUTH_SECRET ?? "",
  // Application mono-utilisateur (ADR-0002) : seule cette adresse peut creer le compte.
  ownerEmail: (process.env.OWNER_EMAIL ?? "").trim().toLowerCase(),
  vapidPublicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? "",
  vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:admin@example.com",
} as const;

export function isPushConfigured(): boolean {
  return settings.vapidPublicKey.length > 0 && settings.vapidPrivateKey.length > 0;
}
