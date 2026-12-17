import type { RepereChiffre } from "@/content/etudes";
import { Avis } from "./Avis";

// Les repères chiffrés d'une section : un tableau dès 48 em, des cartes en dessous (le tableau déborderait au téléphone).
// La première colonne nomme l'option ; la dernière est l'avis, quand la ligne en porte un.

export function TableauReperes({ reperes, legende }: { reperes: RepereChiffre; legende: string }) {
  const { colonnes, lignes } = reperes;
  return (
    <>
      <table className="etude-table">
        <caption className="sr-only">{legende}</caption>
        <thead>
          <tr>
            {colonnes.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.cellules[0]}>
              <th scope="row">{l.cellules[0]}</th>
              {l.cellules.slice(1).map((c, i) => (
                <td key={colonnes[i + 1]}>{c}</td>
              ))}
              {l.avis ? (
                <td>
                  <Avis {...l.avis} />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="etude-cartes" aria-label={legende}>
        {lignes.map((l) => (
          <li key={l.cellules[0]} className="etude-carte">
            <p className="etude-carte__option">{l.cellules[0]}</p>
            <dl className="etude-carte__lignes">
              {l.cellules.slice(1).map((c, i) => (
                <div key={colonnes[i + 1]}>
                  <dt>{colonnes[i + 1]}</dt>
                  <dd>{c}</dd>
                </div>
              ))}
            </dl>
            {l.avis ? <Avis {...l.avis} /> : null}
          </li>
        ))}
      </ul>
    </>
  );
}
