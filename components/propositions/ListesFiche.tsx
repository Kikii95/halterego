import type { QuestionFiche } from "@/lib/propositions/fiche";

// Règles de la séance et « à éviter » (puces), questions et réponses.

export function ListeFiche({ titre, items, evite = false }: { titre: string; items: readonly string[]; evite?: boolean }) {
  if (items.length === 0) return null;
  return (
    <section className={evite ? "surface fiche-liste fiche-liste--eviter" : "surface fiche-liste"}>
      <h3 className="fiche-bloc__titre">{titre}</h3>
      <ul>
        {items.map((t, i) => (
          <li key={`${i}-${t}`}>{t}</li>
        ))}
      </ul>
    </section>
  );
}

export function QuestionsFiche({ questions }: { questions: readonly QuestionFiche[] }) {
  if (questions.length === 0) return null;
  return (
    <section className="fiche-questions" aria-labelledby="fiche-questions">
      <h3 id="fiche-questions" className="fiche-bloc__titre">
        Questions
      </h3>
      <div className="fiche-questions__grille">
        {questions.map((x, i) => (
          <div key={`${i}-${x.q ?? x.r}`} className="surface question">
            {x.q ? <h4 className="question__q">{x.q}</h4> : null}
            {x.r ? <p className="question__r">{x.r}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
