import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { PASSKEY } from "@/core/constants";
import type { AuthUser } from "@/lib/server/services/auth.service";
import { finishLogin, relyingPartyFromHost } from "@/lib/server/services/passkey.service";

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function parseResponse(raw: unknown): AuthenticationResponseJSON | null {
  if (typeof raw !== "string") return null;
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && "id" in value && "response" in value
      ? (value as AuthenticationResponseJSON)
      : null;
  } catch {
    return null;
  }
}

// Point d'entree du fournisseur next-auth « passkey ». null = refus silencieux.
export async function authorizePasskey(raw: unknown, request: Request): Promise<AuthUser | null> {
  const response = parseResponse(raw);
  if (!response) return null;
  const rp = relyingPartyFromHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    request.headers.get("x-forwarded-proto"),
  );
  return finishLogin(response, readCookie(request, PASSKEY.CHALLENGE_COOKIE), rp);
}
