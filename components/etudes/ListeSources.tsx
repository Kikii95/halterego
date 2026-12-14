import type { SourceEtude } from "@/content/etudes";
import { Picto } from "@/components/signature/Picto";
import { ancreSource } from "@/lib/etudes/renvois";

// Les sources numérotées. Avec `ancres`, chaque ligne porte l'ancre visée par les renvois [n] ; le lien externe s'ouvre
// dans un nouvel onglet, sans rien transmettre de la page d'origine.

function texteSource(s: SourceEtude): string {
  const annee = s.annee == null ? "" : ` (${s.annee})`;
  return `${s.auteurs}${annee}. ${s.titre}`;
}

export function ListeSources({ sources, ancres = false }: { sources: readonly SourceEtude[]; ancres?: boolean }) {
  return (
    <ol className="sources">
      {sources.map((s) => (
        <li key={s.numero} id={ancres ? ancreSource(s.numero) : undefined} className="source">
          <span className="source__numero chiffre">[{s.numero}]</span>
          <span className="source__texte">{texteSource(s)}</span>
          <a
            href={s.lien}
            target="_blank"
            rel="noopener noreferrer"
            className="source__lien"
            aria-label={`${s.editeur} : ${s.titre} (nouvel onglet)`}
          >
            {s.editeur}
            <Picto nom="externe" className="size-4" />
          </a>
        </li>
      ))}
    </ol>
  );
}
