import { createHash, randomBytes } from "node:crypto";
import { ACCOUNT } from "@/core/constants";

// Lien de premiere connexion : le jeton en clair n'existe que dans le lien ; la base garde son empreinte.

export interface SetupToken {
  token: string;
  hash: string;
  expiresAt: Date;
}

export function hashSetupToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function newSetupToken(now: Date = new Date()): SetupToken {
  const token = randomBytes(ACCOUNT.SETUP_TOKEN_BYTES).toString("base64url");
  return { token, hash: hashSetupToken(token), expiresAt: new Date(now.getTime() + ACCOUNT.SETUP_TTL_MS) };
}

export function isSetupUsable(expiresAt: Date | null, now: Date = new Date()): boolean {
  return expiresAt !== null && expiresAt.getTime() > now.getTime();
}
