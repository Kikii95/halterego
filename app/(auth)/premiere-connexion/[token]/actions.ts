"use server";

import { AuthError } from "next-auth";
import { isAppError } from "@/core/errors";
import { signIn } from "@/lib/auth";
import type { ActionState } from "@/lib/action-result";
import { completeFirstLogin } from "@/lib/server/services/auth.service";

// Premiere connexion (ADR-0002) : le lien pose le mot de passe, puis la session s'ouvre.
export async function firstLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  if (password !== String(formData.get("confirm") ?? "")) {
    return { ok: false, error: "Les mots de passe ne correspondent pas." };
  }
  let email: string;
  try {
    email = await completeFirstLogin({ token: String(formData.get("token") ?? ""), password });
  } catch (error) {
    return { ok: false, error: isAppError(error) ? error.message : "Première connexion impossible." };
  }
  try {
    await signIn("credentials", { email, password, redirectTo: "/onboarding" });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, error: "Mot de passe enregistré : connecte-toi." };
    throw error; // NEXT_REDIRECT doit se propager
  }
}
