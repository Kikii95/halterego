"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ConsentState } from "@/lib/server/services/consent.service";
import { saveConsentAction } from "@/app/onboarding/actions";

const ROWS: { key: keyof ConsentState; title: string; desc: string; required?: boolean }[] = [
  {
    key: "store_health_data",
    title: "Stocker mes données de forme",
    desc: "Poids, mensurations, repas et séances sont des données de santé (RGPD art. 9). Requis pour utiliser l'application. Retirable à tout moment.",
    required: true,
  },
  {
    key: "analytics",
    title: "Analyses et tendances",
    desc: "Tendance de poids, dépense estimée, progression par exercice. Calculé sur ton compte, aucun tiers.",
  },
  {
    key: "push_reminders",
    title: "Rappels",
    desc: "Notification pour la pesée du matin. Modifiable dans les réglages.",
  },
];

export function ConsentForm({ defaultState }: { defaultState: ConsentState }) {
  const [state, setState] = useState<ConsentState>(defaultState);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveConsentAction(state);
      if (!result.ok) setError(result.error ?? "Échec");
    });
  };

  return (
    <div className="space-y-5">
      {ROWS.map((row) => (
        <div key={row.key} className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor={`consent-${row.key}`} className="flex items-center gap-2">
              {row.title}
              {row.required ? <span className="text-xs text-primary">(requis)</span> : null}
            </Label>
            <p className="text-xs text-muted-foreground">{row.desc}</p>
          </div>
          <Switch
            id={`consent-${row.key}`}
            checked={state[row.key]}
            onCheckedChange={(v) => setState((s) => ({ ...s, [row.key]: v }))}
          />
        </div>
      ))}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button className="min-h-touch w-full" onClick={submit} disabled={pending || !state.store_health_data}>
        {pending ? "Enregistrement…" : "Commencer"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Tu gardes le contrôle : export et suppression totale dans les réglages.
      </p>
    </div>
  );
}
