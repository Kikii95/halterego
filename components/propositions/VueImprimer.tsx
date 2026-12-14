import "@/app/styles/imprimable.css";
import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import type { Fiche } from "@/lib/propositions/fiche";
import { lienFiche } from "@/lib/propositions/ecran";
import { BoutonImprimer } from "./BoutonImprimer";
import { FicheImprimable } from "./FicheImprimable";

// La page de la version imprimable : barre d'actions (écran seulement), puis la feuille. Rien d'autre n'est imprimé.
export function VueImprimer({ fiche }: { fiche: Fiche }) {
  return (
    <div className="imprimer cascade">
      <div className="imprimer__barre">
        <Link href={lienFiche(fiche.id)} className="fiche__retour">
          <Picto nom="chevron" className="fiche__retour-picto" /> Retour à la fiche
        </Link>
        <BoutonImprimer />
      </div>
      <FicheImprimable fiche={fiche} />
    </div>
  );
}
