import { disquesParCote } from "@/lib/training/disques";
import { BARRE, placerDisques } from "./geometrie";

// La barre olympique vue de face, chargée des disques à enfiler de chaque côté (DA § 5).

function classeDisque(kg: number): string {
  return `disque disque-${String(kg).replace(".", "-")}`;
}

function Disques({ parCote, cote }: { parCote: number[]; cote: "gauche" | "droite" }) {
  return (
    <g className={cote}>
      {placerDisques(parCote, cote).map((d, i) => (
        <rect key={`${cote}-${i}`} className={classeDisque(d.kg)} style={{ "--i": i } as React.CSSProperties}
          x={d.x} y={d.y} width={d.l} height={d.h} rx="3" />
      ))}
    </g>
  );
}

export function BarreChargee({ charge, className }: { charge: number; className?: string }) {
  const { parCote, chargeObtenue } = disquesParCote(charge);
  return (
    <svg className={["barre", className].filter(Boolean).join(" ")} viewBox={`0 0 ${BARRE.LARGEUR} ${BARRE.HAUTEUR}`}
      role="img" aria-label={`Barre chargée à ${String(chargeObtenue).replace(".", ",")} kg`}>
      <defs>
        <pattern id="moletage-barre" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 3L3 0L6 3L3 6Z" fill="none" stroke="var(--sol)" strokeWidth=".8" />
        </pattern>
      </defs>
      <rect className="acier" x="0" y="124" width="600" height="12" rx="2" />
      <rect className="acier-clair" x="0" y="117" width="146" height="26" rx="3" />
      <rect className="acier-clair" x="454" y="117" width="146" height="26" rx="3" />
      <rect className="acier" x="136" y="104" width="10" height="52" rx="2" />
      <rect className="acier" x="454" y="104" width="10" height="52" rx="2" />
      <rect className="mollete" x="176" y="124" width="100" height="12" />
      <rect className="mollete" x="324" y="124" width="100" height="12" />
      <Disques parCote={parCote} cote="gauche" />
      <Disques parCote={parCote} cote="droite" />
    </svg>
  );
}
