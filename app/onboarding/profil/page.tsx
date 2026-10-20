import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProfilForm } from "@/components/profil/ProfilForm";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getProfil } from "@/lib/server/services/profil.service";

export const metadata: Metadata = { title: "Calcul de départ", robots: { index: false, follow: false } };

export default async function OnboardingProfilPage() {
  const accountId = await requireAccountId();
  const [profil, timezone] = await Promise.all([getProfil(accountId), getAccountTimezone(accountId)]);
  return (
    <main className="cadre-app__contenu grid gap-6 py-8">
      <PageHeader title="Calcul de départ" description="Six réponses, tes cibles et leur calcul" />
      <ProfilForm initial={profil} timezone={timezone} suite="/" libelleBouton="Enregistrer mes cibles" />
    </main>
  );
}
