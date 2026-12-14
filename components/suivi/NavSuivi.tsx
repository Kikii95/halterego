import Link from "next/link";

// Les trois vues du suivi : la semaine, un exercice, les repas. La vue ouverte porte aria-current et le filet de signal.

export type VueSuivi = "entrainement" | "exercice" | "repas";

const VUES: { vue: VueSuivi; href: string; label: string }[] = [
  { vue: "entrainement", href: "/suivi", label: "Entraînement" },
  { vue: "exercice", href: "/suivi/exercice", label: "Progression" },
  { vue: "repas", href: "/suivi/repas", label: "Repas" },
];

export function NavSuivi({ actif }: { actif: VueSuivi }) {
  return (
    <nav className="suivi-nav" aria-label="Vues du suivi">
      {VUES.map((v) => (
        <Link key={v.vue} href={v.href} className="suivi-nav__lien" aria-current={v.vue === actif ? "page" : undefined}>
          {v.label}
        </Link>
      ))}
    </nav>
  );
}
