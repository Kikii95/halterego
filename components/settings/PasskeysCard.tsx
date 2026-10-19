"use client";

import { useTransition } from "react";
import { Picto } from "@/components/signature/Picto";
import { toast } from "sonner";
import { startRegistration } from "@simplewebauthn/browser";
import { useWebAuthnSupport } from "@/lib/use-webauthn-support";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  beginPasskeyRegistrationAction,
  deletePasskeyAction,
  finishPasskeyRegistrationAction,
} from "@/app/(app)/settings/account-actions";

export interface PasskeyItem {
  id: string;
  name: string;
  createdAt: string;
}

// Nom lisible de l'appareil courant, pour reconnaitre ses passkeys dans la liste.
function deviceName(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "PC Windows";
  return "Appareil";
}

export function PasskeysCard({ passkeys }: { passkeys: PasskeyItem[] }) {
  const supported = useWebAuthnSupport();
  const [pending, startTransition] = useTransition();

  const add = () =>
    startTransition(async () => {
      const begun = await beginPasskeyRegistrationAction();
      if (!begun.ok || !begun.data) {
        toast.error(begun.error ?? "Impossible pour l'instant.");
        return;
      }
      try {
        const response = await startRegistration({ optionsJSON: begun.data });
        const result = await finishPasskeyRegistrationAction(JSON.stringify(response), deviceName());
        if (result.ok) toast.success("Face ID activé sur cet appareil.");
        else toast.error(result.error ?? "Passkey refusée.");
      } catch {
        toast.error("Ajout annulé.");
      }
    });

  const remove = (id: string) =>
    startTransition(async () => {
      const result = await deletePasskeyAction(id);
      if (result.ok) toast.success("Passkey supprimée.");
      else toast.error(result.error ?? "Suppression impossible.");
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Face ID et passkeys</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Connecte-toi d&apos;un regard (Face ID, Touch ID, Windows Hello), sans email ni mot de passe. Le mot de
          passe reste valable en secours.
        </p>
        {passkeys.length > 0 ? (
          <ul className="space-y-2">
            {passkeys.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">ajoutée le {p.createdAt}</span>
                </span>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(p.id)} disabled={pending} aria-label={`Supprimer ${p.name}`}>
                  <Picto nom="corbeille" className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {supported ? (
          <Button type="button" className="min-h-touch w-full" onClick={add} disabled={pending}>
            <Picto nom="visage" className="size-5" aria-hidden /> Activer Face ID sur cet appareil
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground">Ce navigateur ne gère pas les passkeys.</p>
        )}
      </CardContent>
    </Card>
  );
}
