import { Picto } from "@/components/signature/Picto";
import type { EcartRapport } from "@/lib/import/carnet/rapport";
import { formaterNombre } from "@/lib/import/ecran";
import { libelleCollection } from "@/lib/import/ecran-rapport";

// Ce que l'import laisse de côté, avec la raison : rien ne disparaît sans être dit.
export function EcartsCarnet({ ecartes }: { ecartes: EcartRapport[] }) {
  if (ecartes.length === 0) return <p className="import-aide">Rien n'est écarté : tout ce que le fichier contient est lisible.</p>;
  return (
    <details className="depli">
      <summary className="depli__titre">
        Écarté ou à noter <span className="chiffre depli__nombre">{ecartes.length}</span>
        <Picto nom="bas" className="depli__chevron" aria-hidden />
      </summary>
      <ul className="depli__liste">
        {ecartes.map((e) => (
          <li key={`${e.collection}-${e.raison}`} className="depli__ligne">
            <span className="chiffre depli__nom">{formaterNombre(e.nombre)}</span>
            <span className="depli__vers">{libelleCollection(e.collection)}</span>
            <span className="depli__raison">{e.raison}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
