// Les trois lampes du juge (DA § 5) : blanches = validé à la cible, ambre = sous la cible, éteintes = à faire.

export type Verdict = "a-faire" | "valide" | "sous-cible";

const CLASSE: Record<Verdict, string> = { "a-faire": "lampe", valide: "lampe lampe--blanche", "sous-cible": "lampe lampe--ambre" };
const LIBELLE: Record<Verdict, string> = { "a-faire": "Série à faire", valide: "Série validée", "sous-cible": "Série sous la cible" };

export function Lampes({ verdict, juge = false }: { verdict: Verdict; juge?: boolean }) {
  const classes = ["lampes", juge && "lampes--juge lampes--allume"].filter(Boolean).join(" ");
  return (
    <span className={classes} role="img" aria-label={LIBELLE[verdict]}>
      <span className={CLASSE[verdict]} />
      <span className={CLASSE[verdict]} />
      <span className={CLASSE[verdict]} />
    </span>
  );
}
