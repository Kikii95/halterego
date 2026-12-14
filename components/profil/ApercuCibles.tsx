import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { NUTRITION } from "@/core/constants";
import { nombre, type CibleDuJour, type Cibles } from "@/lib/nutrition";
import { estManuelle, etapesAvecCalculee, lectureCalculee, mentionCible } from "./mention-cible";

// Les cibles et leur calcul complet. Partagé par l'onboarding (aperçu en direct) et l'écran Aujourd'hui.

const REFERENCES_CIBLES =
  "Mifflin-St Jeor 1990 · Cunningham 1991 · 7 700 kcal/kg (Wishnofsky 1958) · protéines Morton 2018 et Helms 2014 · lipides Iraki 2019.";

export const SOURCES_CIBLES = `${REFERENCES_CIBLES} Point de départ : la dépense mesurée le remplacera.`;

// Une fois le premier bilan appliqué, la dépense vient de la mesure et non plus du facteur d'activité.
export const sourcesCibles = (mesuree: boolean) =>
  mesuree ? `${REFERENCES_CIBLES} Dépense mesurée au bilan du dimanche (méthode MacroFactor).` : SOURCES_CIBLES;

const { KCAL_PAR_G, POURCENT } = NUTRITION;
const MACROS = [
  { cle: "proteinesG", nom: "Protéines", kcalParG: KCAL_PAR_G.PROTEINES },
  { cle: "glucidesG", nom: "Glucides", kcalParG: KCAL_PAR_G.GLUCIDES },
  { cle: "lipidesG", nom: "Lipides", kcalParG: KCAL_PAR_G.LIPIDES },
] as const;

// La répartition des kcal entre les trois macros : une barre en trois tons, graduée tous les dix pour cent.
function Repartition({ cibles }: { cibles: Cibles | CibleDuJour }) {
  const parts = MACROS.map((m) => cibles[m.cle] * m.kcalParG);
  const total = Math.max(1, parts.reduce((a, b) => a + b, 0));
  return (
    <div className="repartition" role="img" aria-label={MACROS.map((m, i) => `${m.nom} ${Math.round((parts[i]! / total) * POURCENT)} %`).join(", ")}>
      {MACROS.map((m, i) => (
        <span key={m.cle} className={`repartition__part repartition__part--${i + 1}`} style={{ "--part": parts[i]! / total, "--i": i } as React.CSSProperties} />
      ))}
    </div>
  );
}

interface ApercuCiblesProps {
  cibles: Cibles | CibleDuJour;
  ouvert?: boolean;
  // Total d'un jour de séance d'une cible réglée à la main avec bonus.
  kcalJourDeSeance?: number | null;
}

export function ApercuCibles({ cibles, ouvert = false, kcalJourDeSeance = null }: ApercuCiblesProps) {
  const mention = mentionCible(cibles);
  return (
    <div className="grid gap-4">
      <CalculDeplie
        valeur={
          <span key={cibles.kcal} className="apercu__chiffre">
            {nombre(cibles.kcal)} <span className="unite">kcal par jour</span>
          </span>
        }
        lignes={etapesAvecCalculee(cibles)}
        source={SOURCES_CIBLES}
        ouvert={ouvert}
      />
      {estManuelle(cibles) ? (
        <p className="mention-cible">
          Cible {mention} · {lectureCalculee(cibles)}
          {kcalJourDeSeance != null ? ` · jour de séance : ${nombre(kcalJourDeSeance)} kcal` : ""}
        </p>
      ) : null}
      <dl className="surface apercu__macros" data-lueur>
        <Repartition cibles={cibles} />
        {MACROS.map((m, i) => (
          <div key={m.cle} className={`apercu__macro apercu__macro--${i + 1}`}>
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
