import { ANCRE_SOURCES, SOURCES } from "@/content/etudes";
import { Picto } from "@/components/signature/Picto";
import { noteFin } from "@/lib/etudes/note-fin";
import { ListeSources } from "./ListeSources";

// Toutes les sources, dans l'ordre des renvois [n] (#sources), puis la note sur la portée des études.
export function SourcesEtudes() {
  return (
    <details id={ANCRE_SOURCES} className="surface etude" aria-labelledby="sources-titre">
      <summary className="etude__resume">
        <span className="etude__numero chiffre">·</span>
        <span className="etude__titres">
          <h3 id="sources-titre" className="etude__titre">
            Sources
          </h3>
          <span className="preuve">{SOURCES.length} études</span>
        </span>
        <Picto nom="bas" className="etude__chevron" />
      </summary>
      <div className="etude__corps">
        <div className="etude-sources">
          <p className="libelle">Toutes les sources, dans l&apos;ordre des renvois</p>
          <ListeSources sources={SOURCES} ancres />
        </div>
        <p className="note-etude">{noteFin()}</p>
      </div>
    </details>
  );
}
