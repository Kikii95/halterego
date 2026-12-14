import type { Metadata } from "next";
import Link from "next/link";
import { EtatVideAucunResultat, EtatVideAucuneSeance } from "@/components/propositions/EtatVideSeances";
import { ListeSeances } from "@/components/propositions/ListeSeances";
import { RechercheSeances } from "@/components/propositions/RechercheSeances";
import { PageHeader } from "@/components/shared/PageHeader";
import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { affichesDepuisUrl, lectureListe, lienListe, noteEcartees, pluriel, rechercheDepuisUrl, tranche } from "@/lib/propositions/ecran";
import { filtrerFiches } from "@/lib/propositions/fiche";
import { requireAccountId } from "@/lib/server/current-user";
import { listerPropositions } from "@/lib/server/services/propositions.service";

export const metadata: Metadata = { title: "Séances à proposer" };

type Parametres = { [P in "q" | "n"]?: string | string[] };

// La liste des séances à proposer, la plus récente d'abord ; la recherche et la pagination se jouent côté serveur.
export default async function SeancesAProposerPage({ searchParams }: { searchParams: Promise<Parametres> }) {
  const accountId = await requireAccountId();
  const params = await searchParams;
  const recherche = rechercheDepuisUrl(params[PROPOSITIONS_ECRAN.PARAM_RECHERCHE]);
  const affichees = affichesDepuisUrl(params[PROPOSITIONS_ECRAN.PARAM_AFFICHEES]);
  const { fiches: toutes, ecartees } = await listerPropositions(accountId);
  const fiches = filtrerFiches(toutes, recherche);
  const total = toutes.length;
  const { visibles, restantes } = tranche(fiches, affichees);
  const note = noteEcartees(ecartees);

  return (
    <div className="grid gap-6 cascade">
      <PageHeader title="Séances à proposer" description="Repères · à copier et à envoyer" />
      {total === 0 ? (
        <EtatVideAucuneSeance />
      ) : (
        <>
          <RechercheSeances recherche={recherche} lecture={lectureListe(total, fiches.length, recherche)} />
          {visibles.length === 0 ? <EtatVideAucunResultat recherche={recherche} /> : <ListeSeances fiches={visibles} />}
          {restantes > 0 ? (
            <Link href={lienListe(recherche, affichees + PROPOSITIONS_ECRAN.PAGE)} className="calcul__bouton avant__lien seances-plus">
              Afficher {pluriel(Math.min(PROPOSITIONS_ECRAN.PAGE, restantes), "séance", "séances")} de plus
            </Link>
          ) : null}
        </>
      )}
      {note ? <p className="seances-note">{note}</p> : null}
    </div>
  );
}
