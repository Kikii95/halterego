const SEPARATEUR = " : ";

function decouper(conseil: string): { libelle: string | null; texte: string } {
  const coupe = conseil.indexOf(SEPARATEUR);
  if (coupe < 0) return { libelle: null, texte: conseil };
  return { libelle: conseil.slice(0, coupe), texte: conseil.slice(coupe + SEPARATEUR.length) };
}

// Les conseils écrits pour le compte dans le texte même du dossier : le libellé avant « : » passe en tête de ligne.
export function ConseilsEtude({ conseils }: { conseils: readonly string[] }) {
  return (
    <aside className="pour-toi" aria-label="Pour toi">
      <p className="libelle pour-toi__etiquette">Pour toi</p>
      <dl className="pour-toi__lignes">
        {conseils.map((c) => {
          const { libelle, texte } = decouper(c);
          return (
            <div key={c} className="pour-toi__ligne">
              <dt>{libelle ?? "Conseil"}</dt>
              <dd>{texte}</dd>
            </div>
          );
        })}
      </dl>
    </aside>
  );
}
