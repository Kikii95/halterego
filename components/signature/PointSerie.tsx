// L'état d'une série (DA § 5) : point allumé = validée à la cible, cerclé de signal = sous la cible, éteint = à faire.

export type EtatSerie = "a-faire" | "valide" | "sous-cible";

const CLASSE: Record<EtatSerie, string> = { "a-faire": "point", valide: "point point--valide", "sous-cible": "point point--sous-cible" };
const LIBELLE: Record<EtatSerie, string> = { "a-faire": "Série à faire", valide: "Série validée", "sous-cible": "Série sous la cible" };

export function PointSerie({ etat }: { etat: EtatSerie }) {
  return <span className={CLASSE[etat]} role="img" aria-label={LIBELLE[etat]} />;
}
