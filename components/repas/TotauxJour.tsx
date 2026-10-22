import { JaugesMacros } from "@/components/signature/JaugesMacros";
import { Reglet } from "@/components/signature/Reglet";
import { arrondi, type Nutriments } from "@/lib/foods";
import { nombre, type Cibles } from "@/lib/nutrition";

const POURCENT = 100;

// Le pied de la journée (HANDOFF) : mangé sur la cible, puis les jauges des macros.

export function TotauxJour({ total, cibles, action }: { total: Nutriments; cibles: Cibles | null; action?: React.ReactNode }) {
  const t = arrondi(total);
  const reste = cibles ? cibles.kcal - t.kcal : null;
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
      {cibles ? <Reglet part={t.kcal / cibles.kcal} etiquette={`${Math.round((t.kcal / cibles.kcal) * POURCENT)} % de la cible`} /> : null}
      {cibles ? (
        <JaugesMacros
          apports={[
            { macro: "proteines", grammes: t.proteines, cible: cibles.proteinesG },
            { macro: "glucides", grammes: t.glucides, cible: cibles.glucidesG },
            { macro: "lipides", grammes: t.lipides, cible: cibles.lipidesG },
          ]}
        />
      ) : null}
    </section>
  );
}
