import type { Metadata } from "next";
import { Card, CardContent, CardHeader, CardDescription, CardTitle } from "@/components/ui/card";
import { SetPasswordForm } from "@/components/auth/SetPasswordForm";

export const metadata: Metadata = {
  title: "Première connexion",
  robots: { index: false, follow: false },
};

export default async function FirstLoginPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Première connexion</CardTitle>
        <CardDescription>
          Choisis ton mot de passe. Tu pourras ensuite ajouter Face ID dans les réglages.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SetPasswordForm token={token} />
      </CardContent>
    </Card>
  );
}
