// Les jauges des macros (DA § 5) : codées par la luminosité du trait, le signal seulement quand la cible est atteinte.

const NOMS = { proteines: "Protéines", glucides: "Glucides", lipides: "Lipides" } as const;
const POURCENT = 100;

export type Macro = keyof typeof NOMS;

export interface ApportMacro {
  macro: Macro;
  grammes: number;
  cible: number;
  // Un total incomplet (une ligne ne donne pas cette macro) : la valeur est un minimum.
  minimum?: boolean;
}

export function JaugesMacros({ apports }: { apports: ApportMacro[] }) {
  return (
    <div className="jauges">
      {apports.map((a, i) => {
        const part = Math.min(POURCENT, Math.round((a.grammes / a.cible) * POURCENT));
        return (
          <div key={a.macro} className={part >= POURCENT ? "jauge jauge--atteinte" : "jauge"}>
            <span className="jauge__nom">{NOMS[a.macro]}</span>
            <span className="jauge__valeur">
              {a.minimum ? "≥ " : ""}{a.grammes} <small>/ {a.cible} g</small>
              <span className="jauge__part">{part} %</span>
            </span>
            <div className="jauge__rail" role="img" aria-label={`${NOMS[a.macro]} : ${a.minimum ? "au moins " : ""}${a.grammes} g sur ${a.cible} g`}>
              <div className={`jauge__charge jauge__charge--${a.macro}`} style={{ "--part": `${part}%`, "--i": i } as React.CSSProperties} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
