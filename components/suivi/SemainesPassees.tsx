import type { SemaineSuivi } from "@/lib/training";
import { ChoixSemaines } from "./ChoixSemaines";
import { semainesTenues } from "./echelles";
import { LigneSemaine } from "./LigneSemaine";

// Les semaines passées : séances faites contre prévues et tonnage, la semaine en cours d'abord.

export function SemainesPassees({ semaines }: { semaines: readonly SemaineSuivi[] }) {
  const { tenues, finies } = semainesTenues(semaines);
  const prevues = semaines[0]?.prevues ?? 0;
  return (
    <section className="surface suivi-bloc suivi-bloc--passees" data-lueur aria-labelledby="suivi-semaines">
      <div className="suivi-bloc__tete">
        <h2 id="suivi-semaines" className="libelle m-0">
          {semaines.length} semaines
        </h2>
        <p className="suivi-bloc__lecture chiffre">
          {tenues} tenue{tenues > 1 ? "s" : ""} sur {finies} finie{finies > 1 ? "s" : ""}
        </p>
      </div>
      <ol className="semaines" aria-label="Semaines, la plus récente d'abord">
        {semaines.map((s, i) => (
          <LigneSemaine key={s.lundi} semaine={s} courante={i === 0} index={i} />
        ))}
      </ol>
      <p className="suivi-note">
        {prevues > 0
          ? `Semaine tenue : au moins ${prevues} séance${prevues > 1 ? "s" : ""} notée${prevues > 1 ? "s" : ""}, autant que de jours prévus au planning actuel. La semaine en cours n'est pas encore comptée.`
          : "Aucun jour prévu au planning : aucune semaine n'est à tenir."}
      </p>
      <p className="suivi-note">Points : séances notées. Trait : tonnage de la semaine (charge × reps), face à la plus lourde.</p>
      <ChoixSemaines semaines={semaines.length} />
    </section>
  );
}
