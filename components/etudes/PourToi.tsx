import Link from "next/link";
import type { BlocPourToi } from "@/lib/etudes/types";

// Les valeurs de l'appli pour ce compte, chacune avec sa provenance ; le lien mène à l'écran où elles se règlent.
export function PourToi({ bloc }: { bloc: BlocPourToi }) {
  return (
    <aside className="pour-toi" aria-label="Pour toi">
      <p className="libelle pour-toi__etiquette">Pour toi</p>
      <dl className="pour-toi__lignes">
        {bloc.lignes.map((l) => (
          <div key={l.libelle} className="pour-toi__ligne">
            <dt>{l.libelle}</dt>
            <dd>
              <span className="chiffre pour-toi__valeur">{l.valeur}</span>
              {l.detail ? <span className="pour-toi__detail">{l.detail}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      <Link href={bloc.lien.href} className="pour-toi__lien">
        {bloc.lien.libelle}
      </Link>
    </aside>
  );
}
