"use client";

import Link from "next/link";
import { ACCOUNT } from "@/core/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionForm } from "@/components/shared/useActionForm";
import { firstLoginAction } from "@/app/(auth)/premiere-connexion/[token]/actions";

export function SetPasswordForm({ token }: { token: string }) {
  const { state, formAction, pending } = useActionForm(firstLoginAction);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div className="space-y-1.5">
        <Label htmlFor="password">Mot de passe</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={ACCOUNT.PASSWORD_MIN_LEN} required className="min-h-touch" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirmer</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={ACCOUNT.PASSWORD_MIN_LEN} required className="min-h-touch" />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" className="min-h-touch w-full" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer et me connecter"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/login" className="underline">
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}
