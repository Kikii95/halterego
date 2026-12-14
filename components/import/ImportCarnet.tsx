"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApercuCarnet } from "./ApercuCarnet";
import { DepotFichier } from "./DepotFichier";
import { MessageErreur } from "./MessageErreur";
import { RapportFinal } from "./RapportFinal";
import { useImportCarnet, type Phase } from "./useImportCarnet";

const OCCUPEES: readonly Phase[] = ["lecture", "apercu-en-cours", "import-en-cours"];
const LECTURE: Partial<Record<Phase, string>> = {
  lecture: "Lecture du fichier…",
  "apercu-en-cours": "Calcul de l'aperçu…",
};

// L'écran d'import : dépôt, aperçu, import, rapport. La présentation seule ; la machine est dans useImportCarnet.
export function ImportCarnet() {
  const { etat, choisir, apercu, importer, recommencer, reprendreCible } = useImportCarnet();
  const { phase, fichier, erreur, resultat } = etat;
  const occupe = OCCUPEES.includes(phase);

  if (phase === "fini" && resultat) return <RapportFinal resultat={resultat} onRecommencer={recommencer} />;
  return (
    <div className="import">
      <Card>
        <CardHeader>
          <CardTitle>Ton fichier</CardTitle>
        </CardHeader>
        <CardContent className="import-corps">
          <p className="import-aide">
            Choisis l'export enregistré depuis le carnet muscu. Il est lu dans ton navigateur et envoyé tel quel : HaltèrEgo n'en garde pas de copie, seules les données converties sont écrites, et seulement quand tu cliques sur « Importer ».
          </p>
          <DepotFichier fichier={fichier} occupe={occupe} statut={LECTURE[phase]} onChoisir={choisir} />
          <p className="sr-only" role="status">{LECTURE[phase] ?? ""}</p>
          {erreur && !etat.apercu ? (
            <MessageErreur
              erreur={erreur}
              reessayer={phase === "fichier" ? <Button variant="outline" onClick={apercu}>Réessayer l'aperçu</Button> : undefined}
            />
          ) : null}
        </CardContent>
      </Card>
      {(phase === "apercu" || phase === "import-en-cours") && etat.apercu ? (
        <ApercuCarnet
          apercu={etat.apercu}
          reprendreCible={etat.reprendreCible}
          occupe={occupe}
          erreur={erreur}
          onReprendreCible={reprendreCible}
          onImporter={importer}
        />
      ) : null}
    </div>
  );
}
