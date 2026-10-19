import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-shell/AppHeader";
import { BottomNav } from "@/components/app-shell/BottomNav";
import { OfflineSync } from "@/components/pwa/OfflineSync";
import { requireAccountId } from "@/lib/server/current-user";
import { hasRequiredConsent } from "@/lib/server/services/consent.service";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const accountId = await requireAccountId();
  if (!(await hasRequiredConsent(accountId))) redirect("/onboarding");

  return (
    <div className="flex min-h-dvh flex-col">
      <OfflineSync />
      <AppHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5">{children}</main>
      <BottomNav />
    </div>
  );
}
