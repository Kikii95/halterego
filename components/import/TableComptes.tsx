import { formaterNombre } from "@/lib/import/ecran";
import type { LigneCompte } from "@/lib/import/ecran-rapport";

// Les comptes par table, en vrai tableau (lu ligne par ligne au lecteur d'écran). Avant l'import : ce que le fichier contient ;
// après : ce qui a été ajouté et ce qui était déjà là. Une table vide s'éteint, elle ne s'efface pas.
export function TableComptes({ lignes, apres, legende }: { lignes: LigneCompte[]; apres: boolean; legende: string }) {
  return (
    <table className="comptes">
      <caption className="sr-only">{legende}</caption>
      <thead>
        <tr>
          <th scope="col" className="libelle">Table</th>
          <th scope="col" className="libelle comptes__nombre">{apres ? "Ajoutés" : "Dans le fichier"}</th>
          {apres ? <th scope="col" className="libelle comptes__nombre">Déjà là</th> : null}
        </tr>
      </thead>
      <tbody>
        {lignes.map((ligne) => (
          <tr key={ligne.cle} data-vide={ligne.total === 0 || undefined}>
            <th scope="row">{ligne.libelle}</th>
            <td className="comptes__nombre chiffre">{formaterNombre(apres ? (ligne.ajoutes ?? 0) : ligne.total)}</td>
            {apres ? <td className="comptes__nombre chiffre">{formaterNombre(ligne.existants ?? 0)}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
