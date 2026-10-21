import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { nombre, type Cibles } from "@/lib/nutrition";

// Les cibles et leur calcul complet. Partagé par l'onboarding (aperçu en direct) et l'écran Aujourd'hui.

const REFERENCES_CIBLES =
  "Mifflin-St Jeor 1990 · Cunningham 1991 · 7 700 kcal/kg (Wishnofsky 1958) · protéines Morton 2018 et Helms 2014 · lipides Iraki 2019.";

export const SOURCES_CIBLES = `${REFERENCES_CIBLES} Point de départ : la dépense mesurée le remplacera.`;

// Une fois le premier bilan appliqué, la dépense vient de la mesure et non plus du facteur d'activité.
export const sourcesCibles = (mesuree: boolean) =>
  mesuree ? `${REFERENCES_CIBLES} Dépense mesurée au bilan du dimanche (méthode MacroFactor).` : SOURCES_CIBLES;

const MACROS = [
  { cle: "proteinesG", nom: "Protéines" },
  { cle: "glucidesG", nom: "Glucides" },
  { cle: "lipidesG", nom: "Lipides" },
] as const;

export function ApercuCibles({ cibles, ouvert = false }: { cibles: Cibles; ouvert?: boolean }) {
  return (
    <div className="grid gap-4">
      <CalculDeplie
        valeur={
          <span key={cibles.kcal} className="apercu__chiffre">
            {nombre(cibles.kcal)} <span className="unite">kcal par jour</span>
          </span>
        }
        lignes={cibles.etapes}
        source={SOURCES_CIBLES}
        ouvert={ouvert}
      />
      <dl className="surface apercu__macros" data-lueur>
        {MACROS.map((m) => (
          <div key={m.cle} className="apercu__macro">
            <dt className="libelle">{m.nom}</dt>
            <dd key={cibles[m.cle]} className="apercu__grammes">
              {cibles[m.cle]} <span className="unite">g</span>
            </dd>
          </div>
        ))}
      </dl>
      {cibles.alertes.length > 0 ? (
        <ul className="apercu__alertes" role="status">
          {cibles.alertes.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
