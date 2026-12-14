"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { creerExercicePersoAction, mettreAJourExercicePersoAction } from "@/app/(app)/seance/programme/actions";
import { Button } from "@/components/ui/button";
import { PROGRAMME_PERSO } from "@/core/constants";
import type { Materiel } from "@/lib/training";
import { ChampChoix, ChampInterrupteur, ChampTexte } from "./Champs";
import { ChoixMuscles } from "./ChoixMuscles";
import { choisirMuscle, entreeDepuisExercice, type ExerciceForme } from "./editeur-exercice";
import { erreursExercice, type ErreurSaisie } from "./editeur-validation";
import { LIBELLE_MATERIEL } from "./libelles";

// Créer ou modifier un exercice personnel : nom, muscles, matériel, unité, case à cocher. Un exercice en case à cocher
// ne travaille aucun muscle (ni volume, ni record) ; un exercice en secondes se note en durée.

interface EditeurExerciceProps {
  initial: ExerciceForme;
  idsPris: readonly string[];
  onFini: () => void;
}

const estMateriel = (valeur: string): valeur is Materiel => valeur in LIBELLE_MATERIEL;
const OPTIONS_MATERIEL = Object.entries(LIBELLE_MATERIEL).map(([valeur, nom]) => ({ valeur, nom }));

export function EditeurExercice({ initial, idsPris, onFini }: EditeurExerciceProps) {
  const [forme, setForme] = useState(initial);
  const [erreurs, setErreurs] = useState<ErreurSaisie[]>([]);
  const [enCours, demarrer] = useTransition();
  const creation = forme.id === null;
  const maj = (patch: Partial<ExerciceForme>) => setForme((f) => ({ ...f, ...patch }));

  const enregistrer = () =>
    demarrer(async () => {
      const entree = entreeDepuisExercice(forme, new Set(idsPris));
      const trouvees = erreursExercice(entree);
      setErreurs(trouvees);
      if (trouvees.length > 0) return;
      const r = await (creation ? creerExercicePersoAction(entree) : mettreAJourExercicePersoAction(entree));
      if (!r.ok) return void setErreurs([{ lieu: "Enregistrement", message: r.error ?? "Échec" }]);
      toast.success(creation ? "Exercice créé" : "Exercice enregistré");
      onFini();
    });

  return (
    <form className="surface groupe editeur-exercice" data-lueur noValidate aria-busy={enCours} onSubmit={(e) => { e.preventDefault(); enregistrer(); }}>
      <ChampTexte id="exo-nom" label="Nom de l'exercice" value={forme.nom} onChange={(nom) => maj({ nom })} saisie={{ required: true, maxLength: PROGRAMME_PERSO.NOM_MAX }} />
      <ChampInterrupteur id="exo-case" label="Case à cocher" aide="Échauffement, cardio : on le coche, sans charge ni répétitions." checked={forme.aCocher} onChange={(aCocher) => maj({ aCocher })} />
      {forme.aCocher ? null : (
        <>
          <ChoixMuscles legende="Muscles principaux" choisis={forme.primaires} onBasculer={(m) => setForme((f) => choisirMuscle(f, "primaires", m))} aide="Une série compte pour chacun." />
          <ChoixMuscles legende="Muscles secondaires" choisis={forme.secondaires} onBasculer={(m) => setForme((f) => choisirMuscle(f, "secondaires", m))} aide="Une série compte pour moitié." />
          <ChampInterrupteur id="exo-poly" label="Polyarticulaire" aide="Plusieurs articulations travaillent : le repos par défaut est plus long." checked={forme.polyarticulaire} onChange={(polyarticulaire) => maj({ polyarticulaire })} />
          <ChampInterrupteur id="exo-secondes" label="Se note en secondes" aide="Gainage, planche : la durée remplace les répétitions." checked={forme.unite === "s"} onChange={(s) => maj({ unite: s ? "s" : "reps" })} />
        </>
      )}
      <ChampChoix id="exo-materiel" label="Matériel" value={forme.materiel} onChange={(m) => estMateriel(m) && maj({ materiel: m })} options={OPTIONS_MATERIEL} />
      {erreurs.length > 0 ? (
        <ul className="editeur__erreurs" role="alert">
          {erreurs.map((x, i) => (
            <li key={`${x.lieu}-${i}`}><strong>{x.lieu}</strong> : {x.message}</li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" size="lg" onClick={onFini}>Annuler</Button>
        <Button type="submit" size="lg" disabled={enCours}>{creation ? "Créer l'exercice" : "Enregistrer"}</Button>
      </div>
    </form>
  );
}
