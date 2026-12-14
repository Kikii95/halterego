"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ConsentPurpose } from "@/core/constants";
import type { ConsentState } from "@/lib/server/services/consent.service";
import { setConsentAction } from "@/app/(app)/settings/privacy/actions";

const LABELS: Record<ConsentPurpose, { title: string; hint: string }> = {
  store_health_data: {
    title: "Stocker mes données de forme",
    hint: "Requis pour utiliser l'app. Poids, mensurations, repas et séances sont des données de santé (RGPD art. 9). Retirer ce consentement bloque l'application.",
  },
  analytics: {
    title: "Analyses et tendances",
    hint: "Calculer la tendance de poids, la dépense estimée et la progression par exercice.",
  },
  push_reminders: {
    title: "Rappels",
    hint: "Recevoir une notification, par exemple pour la pesée du matin.",
  },
  claude_connector: {
    title: "Connecteur Claude",
    hint: "Laisser Claude lire et écrire tes données de santé (poids, repas, séances) quand tu le lui demandes. Elles sont envoyées à Anthropic dans la conversation. Désactivé par défaut.",
  },
};

export function ConsentManager({ initial }: { initial: ConsentState }) {
  const [state, setState] = useState(initial);

  const toggle = async (purpose: ConsentPurpose, granted: boolean) => {
    setState((s) => ({ ...s, [purpose]: granted }));
    const result = await setConsentAction(purpose, granted);
    if (!result.ok) {
      setState((s) => ({ ...s, [purpose]: !granted }));
      toast.error(result.error ?? "Échec");
      return;
    }
    toast.success(granted ? "Consentement accordé" : "Consentement retiré");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Consentements</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {(Object.keys(LABELS) as ConsentPurpose[]).map((purpose) => (
          <div key={purpose} className="flex items-start justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor={`consent-${purpose}`}>{LABELS[purpose].title}</Label>
              <p className="text-xs text-muted-foreground">{LABELS[purpose].hint}</p>
            </div>
            <Switch
              id={`consent-${purpose}`}
              checked={state[purpose]}
              onCheckedChange={(v) => toggle(purpose, v)}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
