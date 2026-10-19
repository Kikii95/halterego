import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { NotificationsToggle } from "@/components/settings/NotificationsToggle";
import { PasskeysCard } from "@/components/settings/PasskeysCard";
import { EmailCard } from "@/components/settings/EmailCard";
import { listMyPasskeys } from "@/lib/server/services/passkey.service";
import { getAccountEmail } from "@/lib/server/services/auth.service";
import { requireAccountId, getAccountTimezone } from "@/lib/server/current-user";
import { isPushConfigured } from "@/lib/server/push/vapid";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const accountId = await requireAccountId();
  const [tz, passkeyRows, email] = await Promise.all([
    getAccountTimezone(accountId),
    listMyPasskeys(accountId),
    getAccountEmail(accountId),
  ]);
  const passkeys = passkeyRows.map((p) => ({
    id: p.id,
    name: p.name,
    createdAt: p.createdAt.toLocaleDateString("fr-FR", { timeZone: tz }),
  }));
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title="Réglages" description="Connexion, rappels, confidentialité et données." />
      <PasskeysCard passkeys={passkeys} />
      {email ? <EmailCard email={email} /> : null}
      <NotificationsToggle configured={isPushConfigured()} vapidPublicKey={vapidPublicKey} />
      <Link href="/settings/privacy" className="block">
        <Card className="transition-colors hover:bg-accent/40">
          <CardContent className="flex items-center gap-3 px-4 py-4">
            <ShieldCheck className="size-5 text-primary" aria-hidden />
            <div className="flex-1">
              <p className="text-sm font-medium">Confidentialité et données</p>
              <p className="text-xs text-muted-foreground">Consentements, export, suppression (RGPD)</p>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
