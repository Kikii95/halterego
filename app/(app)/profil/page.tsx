import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProfilForm } from "@/components/profil/ProfilForm";
import { getAccountTimezone, requireAccountId } from "@/lib/server/current-user";
import { getProfil } from "@/lib/server/services/profil.service";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const accountId = await requireAccountId();
  const [profil, timezone] = await Promise.all([getProfil(accountId), getAccountTimezone(accountId)]);
  return (
    <div className="grid gap-6">
      <PageHeader title="Profil" description="Ce qui fixe tes cibles" />
      <ProfilForm initial={profil} timezone={timezone} suite="/" libelleBouton="Mettre à jour mes cibles" />
    </div>
  );
}
