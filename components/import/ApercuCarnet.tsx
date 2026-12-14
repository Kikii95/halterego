import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { lignesComptes, phraseSource } from "@/lib/import/ecran-rapport";
import { prerequisManquants, type ErreurImport } from "@/lib/import/ecran";
import type { ApercuImport } from "@/lib/server/services/import-carnet.service";
import { ChoixCible } from "./ChoixCible";
import { EcartsCarnet } from "./EcartsCarnet";
import { ExercicesCarnet } from "./ExercicesCarnet";
import { MessageErreur } from "./MessageErreur";
import { PrerequisImport } from "./PrerequisImport";
import { TableComptes } from "./TableComptes";

interface ApercuCarnetProps {
  apercu: ApercuImport;
  reprendreCible: boolean;
  occupe: boolean;
  erreur: ErreurImport | null;
  onReprendreCible: (reprendre: boolean) => void;
  onImporter: () => void;
}

// L'aperçu chiffré : ce que l'import écrirait, sans rien écrire. Le bouton « Importer » vient en dernier, après les réglages.
export function ApercuCarnet({ apercu, reprendreCible, occupe, erreur, onReprendreCible, onImporter }: ApercuCarnetProps) {
  const { rapport, reglages, prerequis } = apercu;
  const bloque = prerequisManquants(prerequis).length > 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Aperçu : rien n'est encore écrit</CardTitle>
      </CardHeader>
      <CardContent className="import-corps">
        <p className="import-aide">{phraseSource(rapport.sourceProgrammes)}</p>
        <TableComptes lignes={lignesComptes(rapport.comptes)} apres={false} legende="Ce que le fichier contient, table par table" />
        <ExercicesCarnet exercices={rapport.exercices} />
        <EcartsCarnet ecartes={rapport.ecartes} />
        <PrerequisImport prerequis={prerequis} />
        <ChoixCible reglages={reglages} reprendre={reprendreCible} desactive={occupe} onChange={onReprendreCible} />
        {erreur ? <MessageErreur erreur={erreur} /> : null}
        <Button className="import-bouton" size="lg" disabled={occupe || bloque} onClick={onImporter}>
          {occupe ? "Import en cours…" : "Importer"}
        </Button>
        <p className="import-aide">Rejouable sans doublon : ce qui est déjà dans HaltèrEgo gagne toujours, rien n'est écrasé.</p>
      </CardContent>
    </Card>
  );
}
