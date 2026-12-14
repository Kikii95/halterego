import { type BlocFiche as Bloc, type ExerciceFiche, lienGeste } from "@/lib/propositions/fiche";

// Un bloc d'exercices : nom, puis la liste numérotée (l'échauffement n'est pas numéroté). Le lien du geste s'ouvre dehors.

function Exercice({ x }: { x: ExerciceFiche }) {
  const lien = lienGeste(x.q);
  const mesures = [x.series, x.repos && `repos ${x.repos}`].filter(Boolean).join(" · ");
  return (
    <li className="exo">
      <div className="exo__tete">
        {x.numero ? <span className="exo__numero chiffre">{String(x.numero).padStart(2, "0")}</span> : null}
        <h4 className="exo__nom">{x.n}</h4>
      </div>
      {mesures ? <p className="exo__mesures chiffre">{mesures}</p> : null}
      {x.travaille ? (
        <p className="exo__ligne">
          <span className="libelle">Travaille</span> {x.travaille}
        </p>
      ) : null}
      {x.geste ? (
        <p className="exo__ligne">
          <span className="libelle">Geste</span> {x.geste}
        </p>
      ) : null}
      {lien ? (
        <a href={lien} target="_blank" rel="noopener noreferrer" className="consigne__geste" aria-label={`Voir le geste : ${x.n} (vidéos, nouvel onglet)`}>
          Voir le geste
        </a>
      ) : null}
    </li>
  );
}

export function BlocFiche({ bloc }: { bloc: Bloc }) {
  return (
    <section className={bloc.echauffement ? "surface fiche-bloc fiche-bloc--echauffement" : "surface fiche-bloc"}>
      {bloc.nom ? <h3 className="fiche-bloc__titre">{bloc.nom}</h3> : null}
      {bloc.ex.length > 0 ? (
        <ol className="fiche-bloc__exos">
          {bloc.ex.map((x, i) => (
            <Exercice key={`${x.n}-${i}`} x={x} />
          ))}
        </ol>
      ) : null}
    </section>
  );
}
