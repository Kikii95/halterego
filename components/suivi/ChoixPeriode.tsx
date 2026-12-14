import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { libelleMois, moisPrecedent, moisSuivant } from "./lecture-repas";

// Sept jours ou un mois civil. Dans un mois, les flèches reculent à volonté et n'avancent jamais au-delà d'aujourd'hui.

interface ChoixPeriodeProps {
  periode: "7j" | "mois";
  mois: string | null;
  aujourdHui: string;
}

function Fleche({ href, label, avance }: { href: string | null; label: string; avance: boolean }) {
  const picto = <Picto nom="chevron" className={avance ? undefined : "rotate-180"} />;
  return href ? (
    <Link href={href} className="nav-jour__fleche" aria-label={label}>
      {picto}
    </Link>
  ) : (
    <span className="nav-jour__fleche nav-jour__fleche--fermee" aria-hidden>
      {picto}
    </span>
  );
}

export function ChoixPeriode({ periode, mois, aujourdHui }: ChoixPeriodeProps) {
  const suivant = mois ? moisSuivant(mois, aujourdHui) : null;
  return (
    <div className="suivi-periode">
      <nav className="suivi-choix" aria-label="Période">
        <Link href="/suivi/repas" className="suivi-choix__lien" aria-current={periode === "7j" ? "true" : undefined}>
          7 jours
        </Link>
        <Link href="/suivi/repas?periode=mois" className="suivi-choix__lien" aria-current={periode === "mois" ? "true" : undefined}>
          Mois
        </Link>
      </nav>
      {mois ? (
        <nav className="suivi-periode__mois" aria-label="Changer de mois">
          <Fleche href={`/suivi/repas?periode=mois&mois=${moisPrecedent(mois)}`} label="Mois précédent" avance={false} />
          <span className="suivi-periode__nom">{libelleMois(mois)}</span>
          <Fleche href={suivant ? `/suivi/repas?periode=mois&mois=${suivant}` : null} label="Mois suivant" avance />
        </nav>
      ) : null}
    </div>
  );
}
