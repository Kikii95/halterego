// Les macros chargées comme un rack (DA § 5) : codées par la matière de la craie, jamais par une couleur.

const MATIERE = { proteines: "plein", glucides: "hachure", lipides: "points" } as const;
const NOMS = { proteines: "Protéines", glucides: "Glucides", lipides: "Lipides" } as const;
const POURCENT = 100;

export type Macro = keyof typeof MATIERE;

export interface ApportMacro {
  macro: Macro;
  grammes: number;
  cible: number;
}

export function RackDuJour({ apports }: { apports: ApportMacro[] }) {
  return (
    <div className="rack">
      {apports.map((a, i) => {
        const part = Math.min(POURCENT, Math.round((a.grammes / a.cible) * POURCENT));
        const depasse = a.grammes > a.cible;
        return (
          <div key={a.macro} className={depasse ? "rack__ligne rack__ligne--depasse" : "rack__ligne"}>
            <span className="rack__nom">{NOMS[a.macro]}</span>
            <span className="rack__valeur">
              {a.grammes} <small>/ {a.cible} g</small>
            </span>
            <div className="rack__rail" role="img" aria-label={`${NOMS[a.macro]} : ${a.grammes} g sur ${a.cible} g`}>
              <div className={`rack__charge rack__charge--${MATIERE[a.macro]}`} style={{ "--part": `${part}%`, "--i": i } as React.CSSProperties} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
