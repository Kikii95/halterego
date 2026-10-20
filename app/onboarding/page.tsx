import { redirect } from "next/navigation";

// Onboarding : consentement, puis calcul de départ (/onboarding/profil).
export default function OnboardingPage() {
  redirect("/onboarding/consent");
}
