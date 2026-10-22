// Le réglet (DA v2 § 5) : la graduation d'un instrument, sous chaque titre d'écran. Quand il mesure quelque chose
// (part de la journée mangée, part de la séance faite), le trajet parcouru se trace au signal jusqu'au curseur.

// Un réglet porte toujours sa lecture : l'étiquette mono dit ce que mesure le curseur (« 1 296 / 2 221 kcal »).

interface RegletProps {
  part: number;
  etiquette: string;
  className?: string;
}

export function Reglet({ part, etiquette, className }: RegletProps) {
  return (
    <div className="reglet-lu">
      <Graduation part={part} className={className} />
      <span className="reglet__etiquette">{etiquette}</span>
    </div>
  );
}

function Graduation({ part, className }: { part: number; className?: string }) {
  const mesure = Math.min(1, Math.max(0, part));
  return (
    <div className={["reglet", className].filter(Boolean).join(" ")} style={{ "--part": mesure } as React.CSSProperties} aria-hidden>
      <span className="reglet__parcouru" />
      <span className="reglet__curseur" />
    </div>
  );
}
