"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { creerProgrammePersoAction, mettreAJourProgrammePersoAction } from "@/app/(app)/seance/programme/actions";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { PROGRAMME_PERSO } from "@/core/constants";
import { toursParSemaine, type Exercice } from "@/lib/training";
import { lireDecimal } from "@/components/shared/lire-decimal";
import { ChampLong, ChampTexte } from "./Champs";
import { JourEditeur } from "./JourEditeur";
import { entreeDepuisForme, type ProgrammeForme } from "./editeur-forme";
import { erreursProgramme, type ErreurSaisie } from "./editeur-validation";
import { optionsExercices, optionsMaison } from "./libelles";
import { useEditeurProgramme } from "./useEditeurProgramme";

// Créer ou modifier un programme personnel : le formulaire est contrôlé par le schéma du serveur avant l'envoi,
// et le serveur garde le dernier mot (identifiant pris, exercice inconnu).

interface EditeurProgrammeProps {
  initial: ProgrammeForme;
  exercices: readonly Exercice[];
  // Identifiants de programme déjà pris : un programme neuf n'en reprend aucun.
  idsPris: readonly string[];
}

const RETOUR = "/seance/programme";

export function EditeurProgramme({ initial, exercices, idsPris }: EditeurProgrammeProps) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [erreurs, setErreurs] = useState<ErreurSaisie[]>([]);
  const e = useEditeurProgramme(initial, exercices);
  const tours = toursParSemaine(lireDecimal(e.forme.seancesParSemaine), e.forme.jours.length);
  const { forme } = e;
  const options = useMemo(() => ({ salle: optionsExercices(exercices), maison: optionsMaison(exercices) }), [exercices]);
  const creation = forme.id === null;

  const enregistrer = () =>
    demarrer(async () => {
      const entree = entreeDepuisForme(forme, new Set(idsPris));
      const trouvees = erreursProgramme(entree);
      setErreurs(trouvees);
      if (trouvees.length > 0) return void toast.error(`${trouvees.length} champ${trouvees.length > 1 ? "s" : ""} à corriger`);
      const r = await (creation ? creerProgrammePersoAction(entree) : mettreAJourProgrammePersoAction(entree));
      if (!r.ok) return void setErreurs([{ lieu: "Enregistrement", message: r.error ?? "Échec" }]);
      toast.success(creation ? "Programme créé" : "Programme enregistré");
      router.push(RETOUR);
    });

  return (
    <form className="editeur" noValidate onSubmit={(ev) => { ev.preventDefault(); enregistrer(); }} aria-busy={enCours}>
      <div className="editeur__annuler">
        <Button asChild variant="ghost"><Link href={RETOUR}>Annuler</Link></Button>
      </div>
      <section className="surface groupe" data-lueur>
        <ChampTexte id="prog-nom" label="Nom du programme" value={forme.nom} onChange={(nom) => e.majProgramme({ nom })} saisie={{ required: true, maxLength: PROGRAMME_PERSO.NOM_MAX }} />
        <ChampLong id="prog-description" label="Description" value={forme.description} onChange={(description) => e.majProgramme({ description })} saisie={{ aide: "Facultative : à quoi il sert, pour qui.", maxLength: PROGRAMME_PERSO.DESCRIPTION_MAX }} />
        <div className="groupe__champs">
          <ChampTexte id="prog-rythme" label="Séances par semaine" value={forme.seancesParSemaine} onChange={(seancesParSemaine) => e.majProgramme({ seancesParSemaine })} saisie={{ aide: "6 séances pour 3 journées : chaque journée est faite deux fois par semaine.", nombre: true }} />
        </div>
      </section>
      <div className="editeur__jours">
        {forme.jours.map((j, i) => (
          <JourEditeur
            key={j.cle}
            index={i}
            total={forme.jours.length}
            jour={j}
            exercices={exercices}
            toursParSemaine={tours}
            options={options}
            gestes={{
              onNom: (nom) => e.majJour(j.cle, { nom }),
              onDeplacer: (sens) => e.deplacerJour(i, sens),
              onRetirer: () => e.retirerJour(i),
              onAjouterCreneau: (lieu) => e.ajouterCreneau(j.cle, lieu),
              onCreneau: (lieu, creneauCle, patch) => e.majCreneau(j.cle, lieu, creneauCle, patch),
              onDeplacerCreneau: (lieu, k, sens) => e.deplacerCreneau(j.cle, lieu, k, sens),
              onRetirerCreneau: (lieu, k) => e.retirerCreneau(j.cle, lieu, k),
              onCreerMaison: () => e.creerMaison(j.cle),
              onRetirerMaison: () => e.retirerMaison(j.cle),
            }}
          />
        ))}
        <Button type="button" variant="outline" size="lg" disabled={forme.jours.length >= PROGRAMME_PERSO.JOURS_MAX} onClick={e.ajouterJour}><Picto nom="plus" />Ajouter une journée</Button>
      </div>
      {erreurs.length > 0 ? (
        <ul className="editeur__erreurs" role="alert">
          {erreurs.map((x, i) => (
            <li key={`${x.lieu}-${i}`}><strong>{x.lieu}</strong> : {x.message}</li>
          ))}
        </ul>
      ) : null}
      <div className="editeur__pied">
        <Button type="submit" size="lg" disabled={enCours}>{creation ? "Créer le programme" : "Enregistrer"}</Button>
      </div>
    </form>
  );
}
