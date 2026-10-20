import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-shell/AppHeader";
import { BottomNav } from "@/components/app-shell/BottomNav";
import { OfflineSync } from "@/components/pwa/OfflineSync";
import { requireAccountId } from "@/lib/server/current-user";
import { hasRequiredConsent } from "@/lib/server/services/consent.service";
import { getProfil } from "@/lib/server/services/profil.service";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const accountId = await requireAccountId();
  if (!(await hasRequiredConsent(accountId))) redirect("/onboarding");
  if (!(await getProfil(accountId))) redirect("/onboarding/profil");

  return (
    <div className="cadre-app">
      <OfflineSync />
      <AppHeader />
      <main className="cadre-app__contenu">{children}</main>
      <BottomNav />
    </div>
  );
}
