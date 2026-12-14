import { nombre } from "@/lib/nutrition";
import type { SemaineSuivi } from "@/lib/training";
import { etatSemaine, libelleSemaine, pointsDeSemaine } from "./echelles";

// Une semaine : ses séances en points (pleins = faites), son tonnage en trace, et si elle est tenue.

export function LigneSemaine({ semaine, courante, index }: { semaine: SemaineSuivi; courante: boolean; index: number }) {
  const etat = etatSemaine(semaine, courante);
  const prevues = semaine.prevues > 0 ? ` sur ${semaine.prevues} prévues` : "";
  return (
    <li className={`semaine-ligne${courante ? " semaine-ligne--courante" : ""}`}>
      <span className="libelle">{libelleSemaine(semaine.lundi, courante)}</span>
      <span className="semaine-ligne__points" aria-hidden>
        {pointsDeSemaine(semaine).map((faite, k) => (
          <span key={k} className={faite ? "point point--valide" : "point"} />
        ))}
      </span>
      <span className="sr-only">{`${semaine.seances} séance${semaine.seances > 1 ? "s" : ""}${prevues}`}</span>
      <span className="trace" aria-hidden style={{ "--part": semaine.part, "--i": index } as React.CSSProperties}>
        <span className="trace__part" />
      </span>
      <span className="chiffre semaine-ligne__tonnage">{nombre(Math.round(semaine.tonnage))} kg</span>
      <span className={`semaine-ligne__etat${etat === "tenue" ? " semaine-ligne__etat--tenue" : ""}`}>{etat}</span>
    </li>
  );
}
