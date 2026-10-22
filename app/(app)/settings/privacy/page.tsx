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
    <div className="grid gap-6 cascade">
      <PageHeader
        title="Confidentialité et données"
        description="Poids, mensurations, repas : données de santé (RGPD art. 9)"
      />
      <div className="reglages">
        <ConsentManager initial={consent} />
        <div className="grid gap-[clamp(1rem,2vw,1.75rem)]">
          <DataExportButtons />
          <DangerZone />
        </div>
      </div>
      <p className="m-0 text-sm text-texte-2">
        <Link href="/privacy" className="underline decoration-texte-3 underline-offset-4 hover:decoration-signal">Politique de confidentialité</Link>
      </p>
    </div>
  );
}
