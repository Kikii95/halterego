import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConsentForm } from "@/components/onboarding/ConsentForm";
import { AnneauMarque } from "@/components/signature/AnneauMarque";
import { Picto } from "@/components/signature/Picto";
import { requireAccountId } from "@/lib/server/current-user";
import { getConsentState } from "@/lib/server/services/consent.service";

export const metadata: Metadata = {
  title: "Consentement",
  robots: { index: false, follow: false },
};

// Étape 1 sur 2 : l'arc en montre la moitié.
const PART_ETAPE = 0.5;

export default async function ConsentPage() {
  const accountId = await requireAccountId();
  const state = await getConsentState(accountId);

  return (
    <main className="entree entree--etape">
      <div className="entree__marque">
        <div className="entree__instrument">
          <AnneauMarque part={PART_ETAPE}>
            <Picto nom="bouclier" className="entree__embleme picto" />
          </AnneauMarque>
        </div>
        <p className="libelle m-0">Étape 1 sur 2 · avant le calcul de départ</p>
        <h1 className="entree__titre">Tes données, ton contrôle</h1>
        <p className="entree__texte">
          Poids, repas et séances sont des données de santé. Rien n&apos;est stocké sans ton accord, tout s&apos;exporte
          et s&apos;efface. Voir la{" "}
          <Link href="/privacy" className="underline decoration-texte-3 underline-offset-4 hover:decoration-signal">
            politique de confidentialité
          </Link>
          .
        </p>
      </div>
      <div className="entree__formulaire">
        <Card>
          <CardHeader>
            <CardTitle>Ce que tu autorises</CardTitle>
          </CardHeader>
          <CardContent>
            <ConsentForm defaultState={state} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
