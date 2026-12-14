import { sourcesCibles } from "@/components/profil/ApercuCibles";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import type { VueBilan } from "@/lib/server/services/bilan.service";
import { libelleCible, phraseCibleReglee } from "./cible-bilan";
import { RevenirAuCalcul } from "./RevenirAuCalcul";
import { ValiderBilan } from "./ValiderBilan";
import { Valeur } from "./Valeur";

// L'action due du bilan : la nouvelle cible et « Appliquer ». Réglée à la main, la cible n'est jamais touchée : le bilan montre
// la cible calculée, non appliquée, et propose « Revenir au calcul » (ADR-0005 § 3 c).

function CibleReglee({ vue }: { vue: VueBilan }) {
  const { cibleReglee } = vue;
  if (!cibleReglee) return null;
  return (
    <div className="surface bilan__valider" data-lueur>
      <p className="mention-cible">{phraseCibleReglee(cibleReglee)}</p>
      <RevenirAuCalcul reglage={cibleReglee} />
    </div>
  );
}

export function CibleDuBilan({ vue, nbEtapesDepense }: { vue: VueBilan; nbEtapesDepense: number }) {
  const { calcul, applique, cibleReglee } = vue;
  const cibles = applique && !cibleReglee ? vue.cibles : calcul.cibles;
  const libelle = libelleCible({ applique: applique != null, reglee: cibleReglee != null, ecartKcal: calcul.cibles.kcal - vue.cibles.kcal });
  return (
    <section className={applique ? "bilan__action" : "bilan__action bilan__action--due"}>
      <CalculDeplie
        valeur={<Valeur libelle={libelle} kcal={cibles.kcal} />}
        lignes={cibles.etapes.slice(Math.max(0, nbEtapesDepense - 1))}
        source={sourcesCibles(cibles.depenseMesuree)}
      />
      <CibleReglee vue={vue} />
      {applique ? null : (
        <div className="surface bilan__valider" data-lueur>
          <ValiderBilan
            jour={vue.dimanche}
            kcal={calcul.cibles.kcal}
            reglee={cibleReglee != null}
            plateaux={vue.entrainement.plateaux.length}
            semainesSansAllegement={vue.entrainement.semainesSansAllegement}
            allegementEnCours={vue.entrainement.semaineAllegee != null}
          />
        </div>
      )}
    </section>
  );
}
