import Link from "next/link";
import { ANCRE_SEANCES } from "@/content/etudes";
import { Picto } from "@/components/signature/Picto";
import { PROPOSITIONS_ECRAN } from "@/core/constants";

// Le pont vers les séances à proposer (#seances) : le dossier d'études dit quoi faire, ces fiches le mettent en séance.
export function SeancesAProposer() {
  return (
    <section id={ANCRE_SEANCES} className="surface seances-pont" aria-labelledby="seances-titre" data-lueur>
      <p className="libelle">Pour passer à la pratique</p>
      <h2 id="seances-titre" className="seances-pont__titre">
        Séances à proposer
      </h2>
      <p className="seances-pont__texte">
        Des séances rédigées à partir de ces repères, à copier et à envoyer à quelqu&apos;un qui veut s&apos;y mettre.
      </p>
      <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE} className="seances-pont__lien">
        Voir les séances
        <Picto nom="chevron" className="size-4" />
      </Link>
    </section>
  );
}
