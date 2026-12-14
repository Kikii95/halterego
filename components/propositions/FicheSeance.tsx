import { noteEntreesEcartees } from "@/lib/propositions/ecran";
import type { Fiche } from "@/lib/propositions/fiche";
import { BlocFiche } from "./BlocFiche";
import { ConseilPrincipal } from "./ConseilPrincipal";
import { ListeFiche, QuestionsFiche } from "./ListesFiche";

// La fiche lisible d'une séance à proposer : chapeau, conseil principal, règles, blocs, questions, à éviter, note.
// Le titre, le « pour qui » et la durée sont dans l'en-tête d'écran ; la lecture suit l'ordre du texte copié.

export function FicheSeance({ fiche }: { fiche: Fiche }) {
  const ecartes = noteEntreesEcartees(fiche.ecartes);
  return (
    <article className="fiche" aria-label={fiche.titre}>
      {fiche.chapeau ? <p className="fiche__chapeau">{fiche.chapeau}</p> : null}
      <ConseilPrincipal />
      <ListeFiche titre="Règles de cette séance" items={fiche.regles} />
      <div className="fiche__blocs">
        {fiche.blocs.map((b, i) => (
          <BlocFiche key={`${i}-${b.nom ?? ""}`} bloc={b} />
        ))}
      </div>
      <QuestionsFiche questions={fiche.questions} />
      <ListeFiche titre="À éviter" items={fiche.eviter} evite />
      {fiche.note ? (
        <p className="fiche__note">
          <span className="libelle">Note</span> {fiche.note}
        </p>
      ) : null}
      {ecartes ? <p className="seances-note">{ecartes}</p> : null}
    </article>
  );
}
