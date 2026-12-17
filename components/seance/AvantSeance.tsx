import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { etapesDeSeance, type ExercicePlan } from "@/lib/training";
import { ChoixDate } from "./ChoixDate";
import { InterrupteurMaison } from "./InterrupteurMaison";
import { LigneAvant } from "./LigneAvant";

// Avant de commencer : la séance du jour, chaque exercice avec sa consigne et sa charge proposée.

export interface LieuSeance {
  programmeId: string;
  maison: boolean;
  disponible: boolean;
  onChange: (maison: boolean) => void;
}

export interface EnteteSeance {
  titre: string;
  programmeNom: string;
  dureeMin: number;
}

interface AvantSeanceProps {
  entete: EnteteSeance;
  lieu: LieuSeance;
  exercices: ExercicePlan[];
  // Le jour de la séance et le jour d'aujourd'hui, AAAA-MM-JJ du fuseau du compte.
  jour: { date: string; aujourdHui: string };
  onCommencer: () => void;
  // La bande de la semaine, sous le titre.
  bande?: ReactNode;
}

// La fiche de la séance (DA v2) : séries, durée et volume prévus, lus avant de commencer.
function FicheSeance({ exercices, dureeMin }: { exercices: ExercicePlan[]; dureeMin: number }) {
  const series = exercices.reduce((n, e) => n + e.series, 0);
  const volume = exercices.reduce((kg, e) => kg + (e.unite === "s" ? 0 : (e.proposition.chargeKg ?? 0) * e.proposition.repsCible * e.series), 0);
  return (
    <dl className="surface avant__fiche" data-lueur>
      <div><dt className="libelle">Séries</dt><dd className="grand-chiffre">{series}</dd></div>
      <div><dt className="libelle">Durée</dt><dd className="grand-chiffre">{dureeMin}<span className="unite">min</span></dd></div>
      <div><dt className="libelle">Volume prévu</dt><dd className="grand-chiffre">{nombre(volume)}<span className="unite">kg</span></dd></div>
    </dl>
  );
}

export function AvantSeance({ entete, lieu, exercices, jour, onCommencer, bande }: AvantSeanceProps) {
  const { titre, programmeNom, dureeMin } = entete;
  return (
    <div className="avant cascade">
      <header className="avant__tete entete-ecran">
        <div className="entete-ecran__ligne">
        <div className="grid gap-2">
          <span className="libelle">{programmeNom} · environ {dureeMin} min</span>
          <h1 className="titre-ecran">{titre}</h1>
        </div>
        <nav className="flex flex-wrap gap-2">
          <Link href="/seance/historique" className="calcul__bouton avant__lien">Historique</Link>
          <Link href="/seance/programme" className="calcul__bouton avant__lien">Programme</Link>
          <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE} className="calcul__bouton avant__lien">Séances à proposer</Link>
        </nav>
        </div>
        <hr className="filet entete-ecran__filet" />
        {bande}
        <ChoixDate date={jour.date} aujourdHui={jour.aujourdHui} />
        <InterrupteurMaison actif={lieu.maison} disponible={lieu.disponible} programmeId={lieu.programmeId} onChange={lieu.onChange} />
      </header>
      <ol className="surface avant__liste" data-lueur>
        {etapesDeSeance(exercices).map((etape) => (
          <li key={etape.cle} className="avant__etape">
            {etape.nouvelleZone && etape.zone ? <span className="libelle avant__zone">{etape.zone}</span> : null}
            {etape.superset ? <span className="libelle avant__superset">Superset · enchaîne les deux, repos après le duo</span> : null}
            <ol className="avant__groupe">
              {etape.exercices.map((item) => (
                <LigneAvant key={item.exercice.position} item={item} />
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <aside className="avant__cote">
        <FicheSeance exercices={exercices} dureeMin={dureeMin} />
        <Button size="lg" className="avant__commencer" onClick={onCommencer}>Commencer la séance</Button>
      </aside>
    </div>
  );
}
