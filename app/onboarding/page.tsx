import { redirect } from "next/navigation";

// Phase 0 : l'onboarding se limite au consentement. Le profil (calcul de depart) arrive en phase 2.
export default function OnboardingPage() {
  redirect("/onboarding/consent");
}
