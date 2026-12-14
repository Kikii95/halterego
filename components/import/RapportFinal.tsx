import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { bilanAjoutes, libelleIssue, lignesComptes } from "@/lib/import/ecran-rapport";
import type { ResultatImport } from "@/lib/server/services/import-carnet.service";
import { EcartsCarnet } from "./EcartsCarnet";
import { ExercicesCarnet } from "./ExercicesCarnet";
import { ProgrammeCarnet } from "./ProgrammeCarnet";
import { TableComptes } from "./TableComptes";

// Le rapport de l'import : ce qui est ajouté, ce qui était déjà là, ce que sont devenus les réglages, puis la suite.
export function RapportFinal({ resultat, onRecommencer }: { resultat: ResultatImport; onRecommencer: () => void }) {
  const { rapport, crees, existants, reglages } = resultat;
  return (
    <Card className="import-rapport">
      <CardHeader>
        <CardTitle>Import terminé</CardTitle>
      </CardHeader>
      <CardContent className="import-corps">
        <p className="import-bilan" role="status">{bilanAjoutes(crees)}</p>
        <TableComptes lignes={lignesComptes(rapport.comptes, crees, existants)} apres legende="Ce qui a été ajouté et ce qui était déjà là, table par table" />
        <ul className="import-issues">
          <li>{libelleIssue("tourBras", reglages.tourBras)}</li>
          <li>{libelleIssue("cible", reglages.cible)}</li>
        </ul>
        <ExercicesCarnet exercices={rapport.exercices} />
        <EcartsCarnet ecartes={rapport.ecartes} />
        {rapport.comptes.journees > 0 ? <ProgrammeCarnet /> : null}
        <div className="import-actions">
          {rapport.comptes.seancesAProposer > 0 ? (
            <Button asChild variant="outline" size="lg">
              <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE}>Voir les séances à proposer</Link>
            </Button>
          ) : null}
          <Button variant="outline" size="lg" onClick={onRecommencer}>
            Importer un autre fichier
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
