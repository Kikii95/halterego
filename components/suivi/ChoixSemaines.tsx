import Link from "next/link";
import { SUIVI_ECRAN } from "@/core/constants";

// Huit semaines d'abord ; un semestre ou un an d'un lien (la page se relit côté serveur, rien à garder).

export function ChoixSemaines({ semaines }: { semaines: number }) {
  return (
    <nav className="suivi-choix" aria-label="Durée affichée">
      {SUIVI_ECRAN.SEMAINES_CHOIX.map((n) => (
        <Link key={n} href={n === SUIVI_ECRAN.SEMAINES_CHOIX[0] ? "/suivi" : `/suivi?semaines=${n}`} className="suivi-choix__lien" aria-current={n === semaines ? "true" : undefined}>
          {n} semaines
        </Link>
      ))}
    </nav>
  );
}
