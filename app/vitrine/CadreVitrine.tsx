import type { ReactNode } from "react";
import Link from "next/link";
import { Embleme } from "@/components/signature/Embleme";
import { Picto, type NomPicto } from "@/components/signature/Picto";

const NAV: { label: string; picto: NomPicto; href: string }[] = [
  { label: "Aujourd'hui", picto: "jour", href: "/vitrine/jour" },
  { label: "Séance", picto: "seance", href: "/vitrine/carnet" },
  { label: "Repas", picto: "repas", href: "#" },
  { label: "Bilan", picto: "bilan", href: "#" },
];

// Le cadre de l'app, en maquette : la navigation complète des phases à venir.
export function CadreVitrine({ actif, children }: { actif: string; children: ReactNode }) {
  return (
    <div className="cadre-app">
      <header className="entete-app pt-safe">
        <span className="flex min-h-touch items-center gap-2.5">
          <Embleme className="size-7" />
          <span className="entete-app__nom">HaltèrEgo</span>
        </span>
      </header>
      <main className="cadre-app__contenu">{children}</main>
      <nav className="nav-app pb-safe" aria-label="Navigation principale">
        {NAV.map((r) => (
          <Link key={r.label} href={r.href} aria-current={r.label === actif ? "page" : undefined}>
            <Picto nom={r.picto} />
            <span>{r.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
