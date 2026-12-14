import { Embleme } from "@/components/signature/Embleme";
import { APP } from "@/core/constants";
import { lienGeste, type BlocFiche, type ExerciceFiche, type Fiche } from "@/lib/propositions/fiche";
import { mesuresExercice, metaFeuille, numeroExercice } from "@/lib/propositions/imprimable";
import { CONSEIL_PRINCIPAL } from "@/lib/propositions/texte";

// La feuille A4 d'une séance à proposer, à parité avec le PDF du carnet : titre et durée (sans « pour qui »), chapeau,
// conseil principal, règles, blocs, questions, à éviter, note. Fond blanc et encre noire à l'impression (imprimable.css).

function Exercice({ x }: { x: ExerciceFiche }) {
  const numero = numeroExercice(x);
  const mesures = mesuresExercice(x);
  const lien = lienGeste(x.q);
  return (
    <li className="feuille__exo">
      <p className="feuille__exo-tete">
        {numero ? <span className="feuille__numero">{numero}</span> : null}
        <strong>{x.n}</strong>
      </p>
      {mesures ? <p className="feuille__mesures">{mesures}</p> : null}
      {x.travaille ? <p><em>Travaille</em> {x.travaille}</p> : null}
      {x.geste ? <p><em>Geste</em> {x.geste}</p> : null}
      {lien ? (
        <p>
          <a href={lien} target="_blank" rel="noopener noreferrer" aria-label={`Voir le geste : ${x.n} (vidéos, nouvel onglet)`}>
            Voir le geste
          </a>
        </p>
      ) : null}
    </li>
  );
}

function Bloc({ bloc }: { bloc: BlocFiche }) {
  return (
    <section className="feuille__bloc">
      {bloc.nom ? <h3>{bloc.nom}</h3> : null}
      <ol className="feuille__exos">
        {bloc.ex.map((x, i) => (
          <Exercice key={`${x.n}-${i}`} x={x} />
        ))}
      </ol>
    </section>
  );
}

function Puces({ titre, items }: { titre: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="feuille__bloc">
      <h3>{titre}</h3>
      <ul>
        {items.map((t, i) => (
          <li key={`${i}-${t}`}>{t}</li>
        ))}
      </ul>
    </section>
  );
}

function Conseil() {
  const c = CONSEIL_PRINCIPAL;
  return (
    <section className="feuille__bloc feuille__conseil">
      <p className="feuille__etiquette">Le conseil principal</p>
      <h2>{c.titre}</h2>
      <p>{c.texte}</p>
      <h3>{c.poidsTitre}</h3>
      <ol>
        {c.poids.map((ligne) => (
          <li key={ligne}>{ligne}</li>
        ))}
      </ol>
      <p>
        <em>{c.progresserTitre}</em> {c.progresser}
      </p>
    </section>
  );
}

export function FicheImprimable({ fiche }: { fiche: Fiche }) {
  const meta = metaFeuille(fiche);
  return (
    <article className="feuille" aria-label={fiche.titre}>
      <header className="feuille__tete">
        <Embleme className="feuille__embleme" />
        <span className="feuille__marque">{APP.NAME}</span>
      </header>
      <h1>{fiche.titre}</h1>
      {meta ? <p className="feuille__meta">{meta}</p> : null}
      {fiche.chapeau ? <p>{fiche.chapeau}</p> : null}
      <Conseil />
      <Puces titre="Règles de cette séance" items={fiche.regles} />
      {fiche.blocs.map((b, i) => (
        <Bloc key={`${i}-${b.nom ?? ""}`} bloc={b} />
      ))}
      {fiche.questions.length > 0 ? (
        <section className="feuille__bloc">
          <h3>Questions</h3>
          {fiche.questions.map((x, i) => (
            <div key={`${i}-${x.q ?? x.r}`} className="feuille__question">
              {x.q ? <p><strong>{x.q}</strong></p> : null}
              {x.r ? <p>{x.r}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
      <Puces titre="À éviter" items={fiche.eviter} />
      {fiche.note ? (
        <p className="feuille__bloc">
          <em>Note</em> {fiche.note}
        </p>
      ) : null}
    </article>
  );
}
