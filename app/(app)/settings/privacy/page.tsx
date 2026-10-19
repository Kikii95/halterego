import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { ConsentManager } from "@/components/settings/ConsentManager";
import { DataExportButtons } from "@/components/settings/DataExportButtons";
import { DangerZone } from "@/components/settings/DangerZone";
import { requireAccountId } from "@/lib/server/current-user";
import { getConsentState } from "@/lib/server/services/consent.service";

export const metadata: Metadata = { title: "Confidentialité" };

export default async function PrivacySettingsPage() {
  const accountId = await requireAccountId();
  const consent = await getConsentState(accountId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Confidentialité et données"
        description="Ton poids, tes mensurations et tes repas sont des données de santé (RGPD art. 9)."
      />
      <ConsentManager initial={consent} />
      <DataExportButtons />
      <DangerZone />
      <p className="text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="underline">Politique de confidentialité</Link>
      </p>
    </div>
  );
}
