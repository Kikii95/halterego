import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Embleme } from "@/components/signature/Embleme";
import { Picto, type NomPicto } from "@/components/signature/Picto";
import { SeanceRepos } from "./SeanceRepos";

export const metadata: Metadata = { title: "Vitrine", robots: { index: false, follow: false } };

const RACK: { label: string; picto: NomPicto; actif?: boolean }[] = [
  { label: "Aujourd'hui", picto: "jour" },
  { label: "Séance", picto: "seance", actif: true },
  { label: "Repas", picto: "repas" },
  { label: "Bilan", picto: "bilan" },
];

// Maquette codée de l'écran signature (DA + handoff), pour les captures et la session d'essai. Absente en prod.
export default function VitrinePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <div className="cadre-app">
      <header className="entete-app pt-safe">
        <span className="flex min-h-touch items-center gap-2.5">
          <Embleme className="size-8" />
          <span className="font-heading text-2xl font-extrabold uppercase">HaltèrEgo</span>
        </span>
      </header>
      <main className="cadre-app__contenu">
        <SeanceRepos />
      </main>
      <nav className="rack-nav rack-nav--app pb-safe" aria-label="Navigation principale">
        {RACK.map((r) => (
          <a key={r.label} href="#" aria-current={r.actif ? "page" : undefined}>
            <Picto nom={r.picto} />
            <span>{r.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
