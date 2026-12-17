import type { SectionEtudes } from "@/content/etudes";
import { Picto } from "@/components/signature/Picto";
import { blocPourToi } from "@/lib/etudes/pour-toi";
import { reperesDuCompte } from "@/lib/etudes/reperes-compte";
import type { ContexteEtudes } from "@/lib/etudes/types";
import { Preuve } from "./Avis";
import { ListeSources } from "./ListeSources";
import { ConseilsEtude } from "./ConseilsEtude";
import { PourToi } from "./PourToi";
import { ReperesSecondaires } from "./ReperesSecondaires";
import { TableauReperes } from "./TableauReperes";
import { TexteEtude } from "./TexteEtude";

interface SectionEtudeProps {
  section: SectionEtudes;
  rang: number;
  contexte: ContexteEtudes | null;
}

// Une section repliée : le verdict, les repères chiffrés, ce que montrent les études, les limites, « Pour toi » (si l'appli
// calcule quelque chose pour elle), puis ses sources. L'ancre de la section est l'id du <details>.
export function SectionEtude({ section, rang, contexte }: SectionEtudeProps) {
  const pourToi = blocPourToi(section, contexte);
  const titreId = `${section.ancre}-titre`;
  return (
    <details id={section.ancre} className="surface etude" aria-labelledby={titreId}>
      <summary className="etude__resume">
        <span className="etude__numero chiffre">{String(rang).padStart(2, "0")}</span>
        <span className="etude__titres">
          <h3 id={titreId} className="etude__titre">
            {section.titre}
          </h3>
          <Preuve niveau={section.niveau} />
        </span>
        <Picto nom="bas" className="etude__chevron" />
      </summary>
      <div className="etude__corps">
        <div className="etude-verdict">
          <p className="libelle">Verdict</p>
          <p className="etude-verdict__texte">{section.verdict}</p>
        </div>
        <TableauReperes reperes={reperesDuCompte(section, contexte)} legende={`Repères : ${section.titre}`} />
        {section.reperesSecondaires ? <ReperesSecondaires reperes={section.reperesSecondaires} /> : null}
        <div className="etude-texte">
          <p className="libelle">Ce que montrent les études</p>
          {section.paragraphes.map((p) => (
            <TexteEtude key={p} texte={p} />
          ))}
          {section.limites.map((l) => (
            <TexteEtude key={l} texte={l} classe="note-etude" />
          ))}
        </div>
        {pourToi ? <PourToi bloc={pourToi} /> : null}
        {section.conseils ? <ConseilsEtude conseils={section.conseils} /> : null}
        <div className="etude-sources">
          <p className="libelle">{section.sources.length > 1 ? "Sources de la section" : "Source de la section"}</p>
          <ListeSources sources={section.sources} />
        </div>
      </div>
    </details>
  );
}
