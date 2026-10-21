import { apportsDe, type Aliment } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import { NOM_SOURCE } from "./sources";

// Une liste d'aliments à toucher : nom, provenance, et l'énergie (pour 100 g, ou pour la dernière quantité notée).

interface ListeAlimentsProps {
  titre: string;
  aliments: readonly (Aliment & { derniereQuantiteG?: number })[];
  onChoisir: (a: Aliment) => void;
  vide?: string;
}

function Valeur({ aliment }: { aliment: Aliment & { derniereQuantiteG?: number } }) {
  const q = aliment.derniereQuantiteG;
  if (q == null) {
    return (
      <span className="aliment__valeur chiffre">
        {nombre(aliment.kcal)} <span className="unite">kcal/100 g</span>
      </span>
    );
  }
  return (
    <span className="aliment__valeur chiffre">
      {nombre(q)} g · {nombre(apportsDe(aliment, q).kcal)} <span className="unite">kcal</span>
    </span>
  );
}

export function ListeAliments({ titre, aliments, onChoisir, vide }: ListeAlimentsProps) {
  if (aliments.length === 0 && !vide) return null;
  return (
    <section className="aliments">
      <h2 className="libelle">{titre}</h2>
      {aliments.length === 0 ? (
        <p className="aliments__vide">{vide}</p>
      ) : (
        <ul className="aliments__liste">
          {aliments.map((a, i) => (
            <li key={`${a.source}:${a.ref}`} style={{ "--i": Math.min(i, 12) } as React.CSSProperties}>
              <button type="button" className="aliment" onClick={() => onChoisir(a)}>
                <span className="aliment__nom">{a.nom}</span>
                <span className="aliment__detail">{[NOM_SOURCE[a.source], a.source === "perso" ? null : a.detail].filter(Boolean).join(" · ")}</span>
                <Valeur aliment={a} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
