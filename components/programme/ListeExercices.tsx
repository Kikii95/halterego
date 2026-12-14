"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { creerExercicePersoAction, supprimerExercicePersoAction } from "@/app/(app)/seance/programme/actions";
import { EmptyState } from "@/components/shared/EmptyState";
import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { ENTRAINEMENT } from "@/core/constants";
import type { Exercice, Programme } from "@/lib/training";
import { EditeurExercice } from "./EditeurExercice";
import { LigneExercice } from "./LigneExercice";
import { entreeDepuisExercice, exerciceNeuf, formeDepuisExercice } from "./editeur-exercice";
import { estPersonnel, programmesCitant } from "./editeur-ordre";

// Les exercices du compte. Supprimer agit tout de suite, « Annuler » (toast) le recrée ; un exercice cité par un programme ne
// s'efface pas : le refus du serveur est dit, avec le geste utile (ouvrir le programme qui le cite).

interface ListeExercicesProps {
  exercices: readonly Exercice[];
  programmes: readonly Programme[];
}

// Rien, un exercice neuf, ou l'exercice dont on lit l'identifiant.
type Edition = null | "nouveau" | string;

export function ListeExercices({ exercices, programmes }: ListeExercicesProps) {
  const router = useRouter();
  const [edition, setEdition] = useState<Edition>(null);
  const [occupe, demarrer] = useTransition();
  const perso = exercices.filter((e) => estPersonnel(e.id));
  const idsPris = exercices.map((e) => e.id);
  const fermer = () => {
    setEdition(null);
    router.refresh();
  };

  const retablir = async (exercice: Exercice) => {
    const r = await creerExercicePersoAction(entreeDepuisExercice(formeDepuisExercice(exercice), new Set()));
    if (r.ok) toast.success(`Exercice rétabli : ${exercice.nom}`);
    else toast.error(r.error ?? "Échec");
    router.refresh();
  };

  const supprimer = (exercice: Exercice) =>
    demarrer(async () => {
      const r = await supprimerExercicePersoAction(exercice.id);
      if (!r.ok) {
        const citant = programmesCitant(programmes, exercice.id).find((p) => estPersonnel(p.id));
        const action = citant ? { label: "Ouvrir le programme", onClick: () => router.push(`/seance/programme/${citant.id}`) } : undefined;
        return void toast.error(r.error ?? "Échec", { action });
      }
      toast(`Exercice supprimé : ${exercice.nom}`, { duration: ENTRAINEMENT.ANNULER_SUPPRESSION_MS, action: { label: "Annuler", onClick: () => void retablir(exercice) } });
      router.refresh();
    });

  return (
    <div className="programmes-liste cascade" aria-busy={occupe}>
      {edition === "nouveau" ? <EditeurExercice initial={exerciceNeuf()} idsPris={idsPris} onFini={fermer} /> : null}
      {perso.length === 0 && edition !== "nouveau" ? (
        <EmptyState
          title="Aucun exercice à toi"
          description="Le catalogue couvre l'essentiel. Ajoute ici ce qu'il n'a pas : une machine de ta salle, un gainage, un échauffement à cocher."
          action={<Button size="lg" onClick={() => setEdition("nouveau")}>Créer un exercice</Button>}
        />
      ) : null}
      {perso.length > 0 ? (
        <ul className="produits surface" data-lueur aria-label="Tes exercices">
          {perso.map((e) =>
            edition === e.id ? (
              <li key={e.id} className="produit produit--edition"><EditeurExercice initial={formeDepuisExercice(e)} idsPris={idsPris} onFini={fermer} /></li>
            ) : (
              <LigneExercice key={e.id} exercice={e} citants={programmesCitant(programmes, e.id)} occupe={occupe} onModifier={() => setEdition(e.id)} onSupprimer={() => supprimer(e)} />
            ),
          )}
        </ul>
      ) : null}
      {perso.length > 0 && edition !== "nouveau" ? (
        <div><Button size="lg" variant="outline" onClick={() => setEdition("nouveau")}><Picto nom="plus" />Nouvel exercice</Button></div>
      ) : null}
    </div>
  );
}
