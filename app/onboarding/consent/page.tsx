import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from "@/components/ui/card";
import { ConsentForm } from "@/components/onboarding/ConsentForm";
import { requireAccountId } from "@/lib/server/current-user";
import { getConsentState } from "@/lib/server/services/consent.service";

export const metadata: Metadata = {
  title: "Consentement",
  robots: { index: false, follow: false },
};

export default async function ConsentPage() {
  const accountId = await requireAccountId();
  const state = await getConsentState(accountId);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Tes données, ton contrôle</CardTitle>
          <CardDescription>
            Choisis ce que tu autorises. Voir la{" "}
            <Link href="/privacy" className="underline">
              politique de confidentialité
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConsentForm defaultState={state} />
        </CardContent>
      </Card>
    </main>
  );
}
