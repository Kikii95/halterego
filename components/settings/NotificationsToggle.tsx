"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  pushSupported,
  currentSubscription,
  subscribeBrowser,
  unsubscribeBrowser,
  describePushError,
} from "@/lib/push-client";
import {
  subscribePushAction,
  unsubscribePushAction,
} from "@/app/(app)/settings/notifications-actions";

interface Props {
  configured: boolean;
  vapidPublicKey: string | null;
}

async function enableReminders(vapidPublicKey: string | null): Promise<void> {
  if (!pushSupported()) throw new Error("Navigateur non compatible");
  if (!vapidPublicKey) throw new Error("Notifications non configurees");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Permission refusee");
  const sub = await subscribeBrowser(vapidPublicKey);
  const result = await subscribePushAction(sub.toJSON());
  if (!result.ok) throw new Error(result.error ?? "Echec de l'abonnement");
}

async function disableReminders(): Promise<void> {
  const endpoint = await unsubscribeBrowser();
  if (endpoint) await unsubscribePushAction(endpoint);
}

export function NotificationsToggle({ configured, vapidPublicKey }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    currentSubscription()
      .then((sub) => {
        if (!cancelled) setEnabled(sub !== null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (next: boolean) => {
    setBusy(true);
    try {
      if (next) await enableReminders(vapidPublicKey);
      else await disableReminders();
      setEnabled(next);
      toast.success(next ? "Rappels de coucher actives" : "Rappels desactives");
    } catch (error) {
      toast.error(describePushError(error));
    } finally {
      setBusy(false);
    }
  };

  const hint = configured
    ? "Reçois une notification à l'heure de coucher visée. Nécessite l'autorisation du navigateur."
    : "Indisponible : notifications non configurees sur ce deploiement.";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Rappels de coucher</CardTitle>
      </CardHeader>
      <CardContent className="flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="push-toggle">Notifications push</Label>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <Switch
          id="push-toggle"
          checked={enabled}
          disabled={!configured || busy}
          onCheckedChange={toggle}
        />
      </CardContent>
    </Card>
  );
}
