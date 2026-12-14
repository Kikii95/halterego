import type { SourceEtude } from "@/content/etudes";
import { Picto } from "@/components/signature/Picto";
import { libelleSource } from "@/lib/etudes/libelle-source";
import { ancreSource } from "@/lib/etudes/renvois";

// Les sources numérotées. Avec `ancres`, chaque ligne porte l'ancre visée par les renvois [n] ; le lien externe s'ouvre
// dans un nouvel onglet, sans rien transmettre de la page d'origine.

export function ListeSources({ sources, ancres = false }: { sources: readonly SourceEtude[]; ancres?: boolean }) {
  return (
    <ol className="sources">
      {sources.map((s) => (
        <li key={s.numero} id={ancres ? ancreSource(s.numero) : undefined} className="source">
          <span className="source__numero chiffre">[{s.numero}]</span>
          <span className="source__texte">{libelleSource(s)}</span>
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
