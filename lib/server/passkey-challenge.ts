import { createHmac, timingSafeEqual } from "node:crypto";
import { PASSKEY } from "@/core/constants";

// Defi WebAuthn transporte dans un cookie signe (HMAC AUTH_SECRET) : pas de table, pas d'etat
// serveur. Le jeton porte le but (inscription / connexion), l'utilisateur et l'expiration ;
// toute alteration ou peremption le rend invalide.
export type ChallengePurpose = "register" | "login";

interface ChallengeClaims {
  challenge: string;
  purpose: ChallengePurpose;
  userId: string;
  exp: number;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET manquant");
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function sameMac(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function sealChallenge(challenge: string, purpose: ChallengePurpose, userId = ""): string {
  const claims: ChallengeClaims = { challenge, purpose, userId, exp: Date.now() + PASSKEY.CHALLENGE_TTL_MS };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function openChallenge(token: string | undefined, purpose: ChallengePurpose): ChallengeClaims | null {
  if (!token) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac || !sameMac(mac, sign(payload))) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as ChallengeClaims;
    if (claims.purpose !== purpose || claims.exp < Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}
