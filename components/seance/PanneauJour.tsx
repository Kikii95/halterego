import Link from "next/link";
import { gestesDuJour, majuscule, MOT_ETAT, nomDeJournee, nomJourSemaine, numeroDuJour, type JourDeLaSemaine } from "@/lib/training";
import { ChoixPlanning, type JourneeOption } from "./ChoixPlanning";

// Le jour touché dans la bande : sa règle (repos ou une journée du programme) et ce qu'on peut en ouvrir.

interface PanneauJourProps {
  jour: JourDeLaSemaine;
  programmeId: string;
  journees: readonly JourneeOption[];
  aujourdHui: string;
  onFermer: () => void;
}

export function PanneauJour({ jour, programmeId, journees, aujourdHui, onFermer }: PanneauJourProps) {
  const gestes = gestesDuJour(jour, aujourdHui);
  const prevu = nomDeJournee(journees, jour.prevu);
  return (
    <section
      id="panneau-jour"
      className="surface panneau-jour"
      aria-labelledby="panneau-jour-titre"
      onKeyDown={(e) => {
        if (e.key === "Escape") onFermer();
      }}
    >
      <div className="panneau-jour__tete">
        <h2 id="panneau-jour-titre" className="panneau-jour__titre">{majuscule(nomJourSemaine(jour.jourSemaine))} {numeroDuJour(jour.jour)}</h2>
        <span className="libelle">{MOT_ETAT[jour.etat]}{prevu ? ` · ${prevu}` : ""}</span>
        <button type="button" className="panneau-jour__fermer" onClick={onFermer}>Fermer</button>
      </div>
      <div className="grid gap-2">
        <span className="libelle" id="planning-regle">Prévu chaque {nomJourSemaine(jour.jourSemaine)}</span>
        <ChoixPlanning programmeId={programmeId} jourSemaine={jour.jourSemaine} prevu={jour.prevu} journees={journees} legendeId="planning-regle" />
      </div>
      {gestes.seances.length > 0 || gestes.carnet ? (
        <div className="panneau-jour__gestes">
          {gestes.seances.map((s) => (
            <Link key={s.href} href={s.href} className="calcul__bouton avant__lien">{s.terminee ? "Voir la séance notée" : "Voir la séance commencée"}</Link>
          ))}
          {gestes.carnet ? <Link href={gestes.carnet.href} className="calcul__bouton avant__lien">{gestes.carnet.verbe}</Link> : null}
        </div>
      ) : null}
    </section>
  );
}
