import { sourcesCibles } from "@/components/profil/ApercuCibles";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { jourLong, nombre, signe } from "@/lib/nutrition";
import type { VueBilan } from "@/lib/server/services/bilan.service";
import { CourbePoids } from "./CourbePoids";
import { EntrainementSemaine } from "./EntrainementSemaine";
import { HistoriqueBilans } from "./HistoriqueBilans";
import { ValiderBilan } from "./ValiderBilan";

// Le dimanche (DA § 0) : le seul moment dense. Ce qui est dû d'abord : la nouvelle cible et « Appliquer », en tête de
// la colonne de droite au bureau, en tête de l'écran au pouce. Puis la courbe, le bilan en clair, la dépense mesurée,
// l'entraînement, les bilans passés.

const SOURCE_DEPENSE =
  "Dépense = apports − variation des réserves × 7 700 kcal/kg (méthode MacroFactor). 2 à 8 semaines de données jusqu'à la veille ; jours notés sous 40 % de la cible exclus ; écart retenu plafonné à ±200 kcal par bilan (règle maison).";

function Valeur({ libelle, kcal, unite }: { libelle: string; kcal: number; unite: string }) {
  return (
    <>
      <span className="libelle bilan__libelle">{libelle}</span>
      <span key={kcal} className="apercu__chiffre">
        {nombre(kcal)} <span className="unite">{unite}</span>
      </span>
    </>
  );
}

export function BilanSemaine({ vue }: { vue: VueBilan }) {
  const { calcul, applique } = vue;
  const depense = applique ? { kcal: applique.depenseRetenue, etapes: applique.etapes } : { kcal: calcul.depenseRetenue, etapes: calcul.etapesDepense };
  const cibles = applique ? vue.cibles : calcul.cibles;
  const etapesCible = cibles.etapes.slice(Math.max(0, depense.etapes.length - 1));
  const explication = applique?.explication ?? calcul.explication;
  const ecart = calcul.cibles.kcal - vue.cibles.kcal;
  return (
    <div className="bilan">
      <div className="bilan__colonne bilan__colonne--courbe">
        <CourbePoids points={vue.courbe} dimanche={vue.dimanche} />
        <section className="surface en-clair" data-lueur>
          <span className="libelle">{applique ? `Bilan du ${jourLong(vue.dimanche)} · appliqué` : `Bilan du ${jourLong(vue.dimanche)}`}</span>
          <ul className="en-clair__phrases">
            {explication.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      </div>
      <div className="bilan__colonne bilan__colonne--calcul">
        <section className={applique ? "bilan__action" : "bilan__action bilan__action--due"}>
          <CalculDeplie
            valeur={<Valeur libelle={applique ? "Cible en vigueur" : `Nouvelle cible · ${signe(ecart)} kcal`} kcal={cibles.kcal} unite="kcal par jour" />}
            lignes={etapesCible}
            source={sourcesCibles(cibles.depenseMesuree)}
          />
          {applique ? null : (
            <div className="surface bilan__valider" data-lueur>
              <ValiderBilan
                jour={vue.dimanche}
                kcal={calcul.cibles.kcal}
                plateaux={vue.entrainement.plateaux.length}
                semainesSansAllegement={vue.entrainement.semainesSansAllegement}
                allegementEnCours={vue.entrainement.semaineAllegee != null}
              />
            </div>
          )}
        </section>
        <CalculDeplie
          valeur={<Valeur libelle={calcul.mesure.mesuree || applique?.depenseMesuree ? "Dépense mesurée" : "Dépense retenue"} kcal={depense.kcal} unite="kcal par jour" />}
          lignes={depense.etapes}
          source={SOURCE_DEPENSE}
        />
        <EntrainementSemaine suivi={vue.entrainement} />
        <HistoriqueBilans bilans={vue.historique} />
      </div>
    </div>
  );
}
