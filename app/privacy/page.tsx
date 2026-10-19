import type { Metadata } from "next";
import Link from "next/link";
import { APP } from "@/core/constants";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  robots: { index: false, follow: false },
};

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

function Section({ title, children }: SectionProps) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="space-y-2 text-sm text-muted-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold">Politique de confidentialité</h1>
        <p className="text-sm text-muted-foreground">
          {APP.NAME} est une application personnelle, réservée à son propriétaire.
        </p>
      </header>

      <Section title="Données de santé (RGPD art. 9)">
        <p>
          Le poids, les mensurations, le taux de masse grasse, les repas et les séances sont des{" "}
          <strong>données concernant la santé</strong>. Elles ne sont traitées qu&apos;avec ton
          consentement explicite, retirable à tout moment.
        </p>
      </Section>

      <Section title="Ce qui est stocké">
        <p>
          Uniquement ce que tu saisis, plus les calculs qui en découlent (métabolisme de base, dépense
          estimée, tendance de poids, progression). Le mot de passe est stocké haché (bcrypt), jamais
          en clair.
        </p>
      </Section>

      <Section title="Tes droits">
        <p>
          <strong>Portabilité (art. 20)</strong> : export complet en CSV ou JSON dans Réglages &gt;
          Confidentialité.
        </p>
        <p>
          <strong>Effacement (art. 17)</strong> : effacement des données ou suppression du compte, à
          tout moment, en cascade et sans retour possible.
        </p>
      </Section>

      <Section title="Aucun tiers">
        <p>
          Aucun outil d&apos;analyse ni traceur publicitaire. Les recherches d&apos;aliments vers Open
          Food Facts passent par le serveur et ne transmettent aucune donnée personnelle.
        </p>
      </Section>

      <Section title="Hébergement">
        <p>
          Base Neon et hébergement Vercel, en région Union européenne. Échanges chiffrés (TLS).
        </p>
      </Section>

      <p className="text-xs text-muted-foreground">
        <Link href="/" className="underline">Retour à l&apos;application</Link>
      </p>
    </main>
  );
}
