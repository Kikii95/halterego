"use server";

import { revalidatePath } from "next/cache";
import type { PublicKeyCredentialCreationOptionsJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { AppError } from "@/core/errors";
import { runAction, runActionWith, type ActionResult, type ActionState } from "@/lib/action-result";
import { getAccountId } from "@/lib/server/current-user";
import { changeAccountEmail, getAccountEmail } from "@/lib/server/services/auth.service";
import { beginRegistration, finishRegistration, removePasskey } from "@/lib/server/services/passkey.service";
import {
  clearChallengeCookie,
  currentRelyingParty,
  readChallengeCookie,
  setChallengeCookie,
} from "@/lib/server/passkey-cookie";

async function requireAccount(): Promise<{ id: string; email: string }> {
  const id = await getAccountId();
  const email = id ? await getAccountEmail(id) : null;
  if (!id || !email) throw new AppError("unauthorized", "Session expiree");
  return { id, email };
}

// Adresse de connexion du compte : mot de passe actuel exige.
export async function changeEmailAction(current: string, email: string): Promise<ActionState> {
  return runAction(async () => {
    const account = await requireAccount();
    if (typeof current !== "string" || typeof email !== "string") {
      throw new AppError("validation_error", "Saisie invalide.");
    }
    await changeAccountEmail(account.id, current, email);
    revalidatePath("/settings");
  });
}

// Passkeys : options d'inscription (defi en cookie signe), puis verification et enregistrement.
export async function beginPasskeyRegistrationAction(): Promise<ActionResult<PublicKeyCredentialCreationOptionsJSON>> {
  return runActionWith(async () => {
    const account = await requireAccount();
    const rp = await currentRelyingParty();
    const { options, token } = await beginRegistration(account, rp);
    await setChallengeCookie(token, rp);
    return options;
  });
}

export async function finishPasskeyRegistrationAction(responseJson: string, name: string): Promise<ActionState> {
  return runAction(async () => {
    const account = await requireAccount();
    const response = parseRegistration(responseJson);
    const label = typeof name === "string" ? name : "";
    await finishRegistration(account, response, await readChallengeCookie(), await currentRelyingParty(), label);
    await clearChallengeCookie();
    revalidatePath("/settings");
  });
}

export async function deletePasskeyAction(id: string): Promise<ActionState> {
  return runAction(async () => {
    const account = await requireAccount();
    if (typeof id !== "string") throw new AppError("validation_error", "Saisie invalide.");
    await removePasskey(account.id, id);
    revalidatePath("/settings");
  });
}

function parseRegistration(json: unknown): RegistrationResponseJSON {
  try {
    const value: unknown = typeof json === "string" ? JSON.parse(json) : null;
    if (value && typeof value === "object" && "id" in value && "response" in value) {
      return value as RegistrationResponseJSON;
    }
  } catch {
    // message unique ci-dessous
  }
  throw new AppError("validation_error", "Réponse de l'appareil illisible.");
}
