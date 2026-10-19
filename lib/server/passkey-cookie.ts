import { cookies, headers } from "next/headers";
import { PASSKEY } from "@/core/constants";
import { relyingPartyFromHost, type RelyingParty } from "@/lib/server/services/passkey.service";

const CHALLENGE_MAX_AGE_S = PASSKEY.CHALLENGE_TTL_MS / 1000;

export async function currentRelyingParty(): Promise<RelyingParty> {
  const h = await headers();
  return relyingPartyFromHost(h.get("x-forwarded-host") ?? h.get("host"), h.get("x-forwarded-proto"));
}

export async function setChallengeCookie(token: string, rp: RelyingParty): Promise<void> {
  (await cookies()).set(PASSKEY.CHALLENGE_COOKIE, token, {
    httpOnly: true,
    secure: rp.origin.startsWith("https://"),
    sameSite: "strict",
    path: "/",
    maxAge: CHALLENGE_MAX_AGE_S,
  });
}

export async function readChallengeCookie(): Promise<string | undefined> {
  return (await cookies()).get(PASSKEY.CHALLENGE_COOKIE)?.value;
}

export async function clearChallengeCookie(): Promise<void> {
  (await cookies()).delete(PASSKEY.CHALLENGE_COOKIE);
}
