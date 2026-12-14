import Link from "next/link";

// Deux entrées de la même famille : les programmes, et les exercices qu'ils citent.

const ENTREES = [
  { cle: "programmes", nom: "Programmes", href: "/seance/programme" },
  { cle: "exercices", nom: "Mes exercices", href: "/seance/programme/exercices" },
] as const;

export function NavProgramme({ actuel }: { actuel: (typeof ENTREES)[number]["cle"] }) {
  return (
    <nav aria-label="Programme et exercices" className="prog-nav">
      {ENTREES.map((e) => (
        <Link key={e.cle} href={e.href} className="pastille-quantite" aria-current={e.cle === actuel ? "page" : undefined}>
          {e.nom}
        </Link>
      ))}
    </nav>
  );
}
