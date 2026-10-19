"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeEmailAction } from "@/app/(app)/settings/account-actions";

// Adresse de connexion du compte, changee avec le mot de passe actuel.
export function EmailCard({ email }: { email: string }) {
  const [next, setNext] = useState("");
  const [current, setCurrent] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await changeEmailAction(current, next);
      if (!result.ok) {
        toast.error(result.error ?? "Une erreur est survenue");
        return;
      }
      toast.success("Adresse changée : utilise-la à ta prochaine connexion.");
      setNext("");
      setCurrent("");
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Adresse du compte</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <p className="text-xs text-muted-foreground">Celle qui sert à te connecter : actuellement {email}.</p>
          <div className="space-y-1.5">
            <Label htmlFor="email-next">Nouvelle adresse</Label>
            <Input
              id="email-next"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              value={next}
              onChange={(event) => setNext(event.target.value)}
              className="min-h-touch"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-current">Mot de passe actuel</Label>
            <Input
              id="email-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              className="min-h-touch"
            />
          </div>
          <Button type="submit" variant="outline" className="min-h-touch w-full" disabled={pending || !next || !current}>
            {pending ? "Changement…" : "Changer l'adresse"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
