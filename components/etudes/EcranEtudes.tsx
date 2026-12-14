import { SECTIONS_ETUDES } from "@/content/etudes";
import { entreesSommaire } from "@/lib/etudes/sommaire";
import type { ContexteEtudes } from "@/lib/etudes/types";
import { IntroEtudes } from "./IntroEtudes";
import { RegleFourchette } from "./RegleFourchette";
import { SeancesAProposer } from "./SeancesAProposer";
import { SectionEtude } from "./SectionEtude";
import { SommaireEtudes } from "./SommaireEtudes";
import { SourcesEtudes } from "./SourcesEtudes";

// Le corps de l'écran : le sommaire à gauche (collant dès 64 em), la lecture à droite. Le contexte du compte ne sert qu'aux
// « Pour toi » et au tableau des protéines ; sans lui, ces blocs disparaissent et la lecture reste complète.
export function EcranEtudes({ contexte }: { contexte: ContexteEtudes | null }) {
  return (
    <div className="etudes">
      <div className="etudes__cote">
        <SommaireEtudes entrees={entreesSommaire(SECTIONS_ETUDES)} />
      </div>
      <div className="etudes__lecture">
        <IntroEtudes />
        <RegleFourchette />
        {SECTIONS_ETUDES.map((s, i) => (
          <SectionEtude key={s.id} section={s} rang={i + 1} contexte={contexte} />
        ))}
        <SeancesAProposer />
        <SourcesEtudes />
      </div>
    </div>
  );
}
