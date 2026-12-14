import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { CONSEIL_PRINCIPAL } from "@/lib/propositions/texte";

// Le conseil principal, bloc fixe de toute fiche (le plus visible) : la fourchette de répétitions choisit la charge.
// Chaque cas porte son repère sur un rail, décoratif : le texte dit déjà tout.

export function ConseilPrincipal() {
  const c = CONSEIL_PRINCIPAL;
  return (
    <section className="surface surface--active conseil" aria-labelledby="conseil-titre" data-lueur>
      <p className="libelle m-0">Le conseil principal</p>
      <h2 id="conseil-titre" className="conseil__titre">
        {c.titre}
      </h2>
      <p className="conseil__texte">{c.texte}</p>
      <h3 className="conseil__sous-titre">{c.poidsTitre}</h3>
      <ol className="conseil__poids">
        {c.poids.map((ligne, i) => (
          <li key={ligne} className="conseil__ligne">
            <span className="conseil__rail" aria-hidden style={{ "--pos": PROPOSITIONS_ECRAN.REPERES_FOURCHETTE[i] } as React.CSSProperties}>
              <span className="conseil__repere" />
            </span>
            <span>{ligne}</span>
          </li>
        ))}
      </ol>
      <p className="conseil__progresser">
        <span className="libelle">{c.progresserTitre}</span> {c.progresser}
      </p>
    </section>
  );
}
