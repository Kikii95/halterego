"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import { runActionWith, type ActionResult, type ActionState } from "@/lib/action-result";
import { currentRelyingParty, setChallengeCookie } from "@/lib/server/passkey-cookie";
import { beginLogin } from "@/lib/server/services/passkey.service";

const DEFAULT_REDIRECT = "/";

// N'autorise qu'un chemin interne relatif (anti open-redirect via callbackUrl client).
function safeInternalPath(url: string): string {
  return url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\") ? url : DEFAULT_REDIRECT;
}

// Etape 1 de la connexion par passkey : options WebAuthn + defi signe en cookie httpOnly.
export async function beginPasskeyLoginAction(): Promise<ActionResult<PublicKeyCredentialRequestOptionsJSON>> {
  return runActionWith(async () => {
    const rp = await currentRelyingParty();
    const { options, token } = await beginLogin(rp);
    await setChallengeCookie(token, rp);
    return options;
  });
}

// Etape 2 : next-auth verifie la reponse (fournisseur « passkey ») et ouvre la session.
export async function loginWithPasskeyAction(responseJson: string, callbackUrlRaw: string): Promise<ActionState> {
  const callbackUrl = safeInternalPath(typeof callbackUrlRaw === "string" && callbackUrlRaw ? callbackUrlRaw : DEFAULT_REDIRECT);
  try {
    await signIn("passkey", { response: String(responseJson), redirectTo: callbackUrl });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: "Passkey non reconnue sur cet appareil." };
    throw error; // NEXT_REDIRECT doit se propager
  }
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const callbackUrl = String(formData.get("callbackUrl") ?? "") || "/";
  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Email ou mot de passe incorrect" };
    }
    throw error; // NEXT_REDIRECT doit se propager
  }
}
