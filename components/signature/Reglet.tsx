// Le réglet (DA v2 § 5) : la graduation d'un instrument, sous chaque titre d'écran. Quand il mesure quelque chose
// (part de la journée mangée, part de la séance faite), le trajet parcouru se trace au signal jusqu'au curseur.

interface RegletProps {
  part?: number | null;
  className?: string;
}

export function Reglet({ part, className }: RegletProps) {
  const mesure = part == null ? null : Math.min(1, Math.max(0, part));
  return (
    <div className={["reglet", className].filter(Boolean).join(" ")} style={{ "--part": mesure ?? 0 } as React.CSSProperties} aria-hidden>
      {mesure != null ? (
        <>
          <span className="reglet__parcouru" />
          <span className="reglet__curseur" />
        </>
      ) : null}
    </div>
  );
}
