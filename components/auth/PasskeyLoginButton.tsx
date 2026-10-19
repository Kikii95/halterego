"use client";

import { useState, useTransition } from "react";
import { Picto } from "@/components/signature/Picto";
import { startAuthentication } from "@simplewebauthn/browser";
import { useWebAuthnSupport } from "@/lib/use-webauthn-support";
import { Button } from "@/components/ui/button";
import { beginPasskeyLoginAction, loginWithPasskeyAction } from "@/app/(auth)/login/actions";

// Connexion sans email ni mot de passe : l'appareil propose la passkey enregistree (Face ID,
// Touch ID, Windows Hello). Masque sur un navigateur sans WebAuthn.
export function PasskeyLoginButton({ callbackUrl }: { callbackUrl: string }) {
  const supported = useWebAuthnSupport();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!supported) return null;

  const login = () => {
    setError(null);
    startTransition(async () => {
      const begun = await beginPasskeyLoginAction();
      if (!begun.ok || !begun.data) {
        setError(begun.error ?? "Connexion impossible pour l'instant.");
        return;
      }
      try {
        const response = await startAuthentication({ optionsJSON: begun.data });
        const result = await loginWithPasskeyAction(JSON.stringify(response), callbackUrl);
        if (!result.ok) setError(result.error ?? "Passkey non reconnue.");
      } catch {
        setError("Connexion annulée.");
      }
    });
  };

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="min-h-touch w-full" onClick={login} disabled={pending}>
        <Picto nom="visage" className="size-5" aria-hidden />
        {pending ? "Vérification…" : "Se connecter avec Face ID"}
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <p className="text-center text-xs text-muted-foreground">ou avec ton mot de passe</p>
    </div>
  );
}
