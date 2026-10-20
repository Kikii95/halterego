import { disquesParCote } from "@/lib/training/disques";
import { BARRE, placerDisques } from "./geometrie";

// Le plan de charge (DA § 5) : la barre vue de face en schéma coté, monochrome, disques à enfiler de chaque côté.

const LOURD_KG = 15;

function Disques({ parCote, cote }: { parCote: number[]; cote: "gauche" | "droite" }) {
  return (
    <g className={cote}>
      {placerDisques(parCote, cote).map((d, i) => (
        <rect key={`${cote}-${i}`} className={d.kg >= LOURD_KG ? "plan__disque plan__disque--lourd" : "plan__disque"}
          style={{ "--i": i } as React.CSSProperties} x={d.x} y={d.y} width={d.l} height={d.h} rx="4" />
      ))}
    </g>
  );
}

export function PlanDeCharge({ charge, className }: { charge: number; className?: string }) {
  const { parCote, chargeObtenue } = disquesParCote(charge);
  return (
    <svg className={["plan", className].filter(Boolean).join(" ")} viewBox={`0 0 ${BARRE.LARGEUR} ${BARRE.HAUTEUR}`}
      role="img" aria-label={`Barre chargée à ${String(chargeObtenue).replace(".", ",")} kg`}>
      <rect className="plan__axe" x="146" y="127" width="308" height="6" rx="3" />
      <rect className="plan__manchon" x="4" y="120" width="142" height="20" rx="4" />
      <rect className="plan__manchon" x="454" y="120" width="142" height="20" rx="4" />
      <rect className="plan__butee" x="136" y="108" width="8" height="44" rx="2" />
      <rect className="plan__butee" x="456" y="108" width="8" height="44" rx="2" />
      <Disques parCote={parCote} cote="gauche" />
      <Disques parCote={parCote} cote="droite" />
    </svg>
  );
}
