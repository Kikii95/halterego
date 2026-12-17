import { useState } from "react";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { PROGRAMME_PERSO, VERSION_MAISON } from "@/core/constants";
import { catalogueAvec, volumeCreneaux, type Exercice } from "@/lib/training";
import { ChampTexte, type OptionChoix } from "./Champs";
import { ListeCreneaux } from "./ListeCreneaux";
import { OngletsLieu } from "./OngletsLieu";
import { VolumeParMuscle } from "./VolumeParMuscle";
import { creneauxCompte, type CreneauForme, type JourForme, type Lieu } from "./editeur-forme";

// Une journée du programme : son nom, ses exercices dans l'ordre, de quoi en ajouter, en salle et à la maison (deux onglets).
// Monter et descendre au bouton, sans glisser-déposer.

export interface GestesJour {
  onNom: (nom: string) => void;
  onDeplacer: (sens: -1 | 1) => void;
  onRetirer: () => void;
  onAjouterCreneau: (lieu: Lieu) => void;
  onCreneau: (lieu: Lieu, creneauCle: string, patch: Partial<CreneauForme>) => void;
  onDeplacerCreneau: (lieu: Lieu, index: number, sens: -1 | 1) => void;
  onRetirerCreneau: (lieu: Lieu, index: number) => void;
  onCreerMaison: () => void;
  onRetirerMaison: () => void;
}

interface JourEditeurProps {
  index: number;
  total: number;
  jour: JourForme;
  exercices: readonly Exercice[];
  toursParSemaine: number;
  options: { salle: readonly OptionChoix[]; maison: readonly OptionChoix[] };
  gestes: GestesJour;
}

const VIDES: Record<Lieu, string> = {
  salle: "Cette journée n'a pas encore d'exercice.",
  maison: "La version maison n'a pas encore d'exercice : poids du corps, sol, chaise, sac à dos.",
};

export function JourEditeur({ index, total, jour, exercices, toursParSemaine, options, gestes: g }: JourEditeurProps) {
  const [lieu, setLieu] = useState<Lieu>("salle");
  const id = `jour-${jour.cle}`;
  const creneaux = lieu === "maison" ? (jour.maison ?? []) : jour.creneaux;
  const catalogue = catalogueAvec(exercices);
  const volumeSalle = volumeCreneaux(creneauxCompte(jour.creneaux), catalogue, toursParSemaine);
  const volumeMaison = jour.maison ? volumeCreneaux(creneauxCompte(jour.maison), catalogue, toursParSemaine) : null;
  return (
    <section className="surface jour-editeur" data-lueur aria-labelledby={`${id}-titre`}>
      <div className="creneau__tete">
        <h2 id={`${id}-titre`} className="libelle m-0">Journée {index + 1}</h2>
        <div className="gestes">
          <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => g.onDeplacer(-1)} aria-label={`Monter la journée ${index + 1}`}><Picto nom="haut" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={index === total - 1} onClick={() => g.onDeplacer(1)} aria-label={`Descendre la journée ${index + 1}`}><Picto nom="bas" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={total === 1} onClick={g.onRetirer} aria-label={`Retirer la journée ${index + 1}`}><Picto nom="corbeille" /></Button>
        </div>
      </div>
      <ChampTexte id={`${id}-nom`} label="Nom de la journée" value={jour.nom} onChange={g.onNom} saisie={{ aide: "Haut du corps, Jambes, Séance A…", required: true, maxLength: PROGRAMME_PERSO.NOM_MAX }} />
      <OngletsLieu id={id} lieu={lieu} aMaison={jour.maison !== null} onChoisir={setLieu} />
      <div id={`${id}-panneau`} role="tabpanel" aria-labelledby={`${id}-onglet-${lieu}`} className="grid gap-4">
        {lieu === "maison" && jour.maison === null ? (
          <Button type="button" variant="outline" size="lg" onClick={g.onCreerMaison}><Picto nom="plus" />Créer la version maison</Button>
        ) : (
          <ListeCreneaux
            id={`${id}-${lieu}`}
            creneaux={creneaux}
            exercices={exercices}
            options={options[lieu]}
            vide={VIDES[lieu]}
            gestes={{
              onChange: (cle, patch) => g.onCreneau(lieu, cle, patch),
              onDeplacer: (i, sens) => g.onDeplacerCreneau(lieu, i, sens),
              onRetirer: (i) => g.onRetirerCreneau(lieu, i),
              onAjouter: () => g.onAjouterCreneau(lieu),
            }}
          />
        )}
        {lieu === "maison" && jour.maison !== null ? (
          <Button type="button" variant="ghost" onClick={() => { g.onRetirerMaison(); setLieu("salle"); }}><Picto nom="corbeille" />Retirer la version maison</Button>
        ) : null}
      </div>
      <div className="jour-editeur__volumes">
        <div className="grid gap-2"><span className="libelle">Volume prévu · Salle</span><VolumeParMuscle volume={volumeSalle} label="Séries par muscle et par semaine, version salle" /></div>
        {volumeMaison ? <div className="grid gap-2"><span className="libelle">Volume prévu · {VERSION_MAISON.LIBELLE}</span><VolumeParMuscle volume={volumeMaison} label="Séries par muscle et par semaine, version maison" /></div> : null}
      </div>
    </section>
  );
}
