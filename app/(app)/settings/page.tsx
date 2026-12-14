import type { Metadata } from "next";
import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { ETUDES_ECRAN, IMPORT_ECRAN } from "@/core/constants";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/card";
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
    <div className="grid gap-6 cascade">
      <PageHeader title="Réglages" description="Connexion · rappel · confidentialité et données" />
      <div className="reglages">
        <PasskeysCard passkeys={passkeys} />
        {email ? <EmailCard email={email} /> : null}
        <NotificationsToggle configured={isPushConfigured()} vapidPublicKey={vapidPublicKey} />
        <Card>
          <Link href="/settings/privacy" className="reglages__lien">
            <Picto nom="bouclier" aria-hidden />
            <span>
              <span className="reglages__titre">Confidentialité et données</span>
              <span className="reglages__aide">Consentements, export, effacement (RGPD)</span>
            </span>
            <Picto nom="chevron" aria-hidden />
          </Link>
        </Card>
        <Card>
          <Link href={ETUDES_ECRAN.ROUTE} className="reglages__lien">
            <Picto nom="info" aria-hidden />
            <span>
              <span className="reglages__titre">Repères et études</span>
              <span className="reglages__aide">Ce que disent les études, ta règle des fourchettes, séances à proposer</span>
            </span>
            <Picto nom="chevron" aria-hidden />
          </Link>
        </Card>
        <Card>
          <Link href={IMPORT_ECRAN.ROUTE} className="reglages__lien">
            <Picto nom="telecharger" className="reglages__import" aria-hidden />
            <span>
              <span className="reglages__titre">Importer le carnet</span>
              <span className="reglages__aide">Séances, repas, pesées et programmes du carnet muscu</span>
            </span>
            <Picto nom="chevron" aria-hidden />
          </Link>
        </Card>
      </div>
    </div>
  );
}
