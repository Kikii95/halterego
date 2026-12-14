import { ANCRE_REGLE, REGLE_FOURCHETTE } from "@/content/etudes";

// La règle des fourchettes (#regle) : la même pour chaque exercice, où que la fourchette tombe.
export function RegleFourchette() {
  return (
    <section id={ANCRE_REGLE} className="surface surface--active regle" aria-labelledby="regle-titre">
      <p className="libelle">Ta règle</p>
      <h2 id="regle-titre" className="regle__titre">
        {REGLE_FOURCHETTE.titre}
      </h2>
      <p className="regle__texte">{REGLE_FOURCHETTE.texte}</p>
      <ol className="regle__etapes">
        {REGLE_FOURCHETTE.etapes.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ol>
    </section>
  );
}
