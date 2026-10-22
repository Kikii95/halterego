import Link from "next/link";
import { Picto } from "@/components/signature/Picto";

// Hier, demain : la journée affichée se change d'un pouce (un mois en arrière au plus, jamais demain).

const JOUR_COURT = { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" } as const;

export function libelleJour(jour: string, aujourdHui: string): string {
  if (jour === aujourdHui) return "Aujourd'hui";
  return new Date(`${jour}T12:00:00Z`).toLocaleDateString("fr-FR", JOUR_COURT);
}

export function NavJour({ precedent, suivant }: { precedent: string | null; suivant: string | null }) {
  return (
    <nav className="nav-jour" aria-label="Changer de jour">
      {precedent ? (
        <Link href={`/repas?jour=${precedent}`} className="nav-jour__fleche" aria-label="Jour précédent">
          <Picto nom="chevron" className="rotate-180" />
        </Link>
      ) : (
        <span className="nav-jour__fleche nav-jour__fleche--fermee" aria-hidden>
          <Picto nom="chevron" className="rotate-180" />
        </span>
      )}
      {suivant ? (
        <Link href={`/repas?jour=${suivant}`} className="nav-jour__fleche" aria-label="Jour suivant">
          <Picto nom="chevron" />
        </Link>
      ) : (
        <span className="nav-jour__fleche nav-jour__fleche--fermee" aria-hidden>
          <Picto nom="chevron" />
        </span>
      )}
    </nav>
  );
}
