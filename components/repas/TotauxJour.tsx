import { mentionCible } from "@/components/profil/mention-cible";
import { JaugesMacros } from "@/components/signature/JaugesMacros";
import { Reglet } from "@/components/signature/Reglet";
import { arrondi, type Nutriments } from "@/lib/foods";
import { nombre, type CibleDuJour } from "@/lib/nutrition";
import { MENTION_MACROS_PARTIELLES } from "./repas-libre";

const POURCENT = 100;

interface TotauxJourProps {
  total: Nutriments;
  cibles: CibleDuJour | null;
  // Une ligne libre ne donne ni glucides ni lipides : ces deux totaux sont des minimums.
  partiel?: boolean;
  action?: React.ReactNode;
}

// Le pied de la journée (HANDOFF) : mangé sur la cible, puis les jauges des macros.
// La cible dit si elle est réglée à la main (et son bonus d'un jour de séance).

export function TotauxJour({ total, cibles, partiel = false, action }: TotauxJourProps) {
  const t = arrondi(total);
  const reste = cibles ? cibles.kcal - t.kcal : null;
  const mention = cibles ? mentionCible(cibles) : null;
  return (
    <section className="surface totaux" data-lueur aria-label="Total du jour">
      <div className="totaux__tete">
        <p className="totaux__mange">
          <span className="grand-chiffre">{nombre(t.kcal)}</span>
          {cibles ? <span className="unite"> / {nombre(cibles.kcal)} kcal</span> : <span className="unite"> kcal</span>}
        </p>
        {reste != null ? (
          <span className={reste < 0 ? "libelle totaux__reste totaux__reste--depasse" : "libelle totaux__reste"}>
            {reste < 0 ? `${nombre(-reste)} kcal au-dessus` : `reste ${nombre(reste)} kcal`}
          </span>
        ) : null}
        {action}
      </div>
      {mention ? <p className="mention-cible">Cible {mention}</p> : null}
      {cibles ? <Reglet part={t.kcal / cibles.kcal} etiquette={`${Math.round((t.kcal / cibles.kcal) * POURCENT)} % de la cible`} /> : null}
      {cibles ? (
        <JaugesMacros
          apports={[
            { macro: "proteines", grammes: t.proteines, cible: cibles.proteinesG },
            { macro: "glucides", grammes: t.glucides, cible: cibles.glucidesG, minimum: partiel },
            { macro: "lipides", grammes: t.lipides, cible: cibles.lipidesG, minimum: partiel },
          ]}
        />
      ) : null}
      {cibles && partiel ? <p className="champ__aide">{MENTION_MACROS_PARTIELLES}</p> : null}
    </section>
  );
}
