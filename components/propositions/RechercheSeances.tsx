import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { PROPOSITIONS_ECRAN } from "@/core/constants";

// Recherche sans accents ni casse, jouée côté serveur : un formulaire GET, la page se recharge avec `?q=`.
// Elle marche sans JavaScript et rien de ce qui se cherche ne reste dans le navigateur.

interface RechercheSeancesProps {
  recherche: string;
  lecture: string;
}

export function RechercheSeances({ recherche, lecture }: RechercheSeancesProps) {
  return (
    <form role="search" method="get" action={PROPOSITIONS_ECRAN.ROUTE_LISTE} className="seances-recherche">
      <label htmlFor="seances-recherche" className="libelle">
        Chercher une séance (titre ou pour qui)
      </label>
      <div className="seances-recherche__ligne">
        <div className="recherche__champ">
          <Picto nom="loupe" className="recherche__picto" />
          <input
            id="seances-recherche"
            type="search"
            name={PROPOSITIONS_ECRAN.PARAM_RECHERCHE}
            defaultValue={recherche}
            maxLength={PROPOSITIONS_ECRAN.RECHERCHE_MAX}
            placeholder="dos, débutante, jambes…"
            enterKeyHint="search"
            autoComplete="off"
          />
        </div>
        <Button type="submit" variant="outline" size="lg">
          Chercher
        </Button>
      </div>
      <p className="seances-recherche__lecture chiffre" role="status">
        {lecture}
        {recherche ? (
          <>
            {" · "}
            <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE} className="seances-recherche__effacer">
              Effacer la recherche
            </Link>
          </>
        ) : null}
      </p>
    </form>
  );
}
