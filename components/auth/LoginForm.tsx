"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionForm } from "@/components/shared/useActionForm";
import { loginAction } from "@/app/(auth)/login/actions";
import { PasskeyLoginButton } from "@/components/auth/PasskeyLoginButton";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const { state, formAction, pending } = useActionForm(loginAction);

  return (
    <div className="space-y-4">
    <PasskeyLoginButton callbackUrl={callbackUrl} />
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="min-h-touch" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Mot de passe</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required className="min-h-touch" />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      <Button type="submit" variant="outline" className="min-h-touch w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
    </div>
  );
}
