"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { toast } from "sonner";
import { choisirProgrammeActifAction, creerProgrammePersoAction, supprimerProgrammePersoAction } from "@/app/(app)/seance/programme/actions";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { ENTRAINEMENT } from "@/core/constants";
import { catalogueAvec, type Exercice, type Programme } from "@/lib/training";
import { CarteProgramme } from "./CarteProgramme";
import { entreeDepuisProgramme } from "./editeur-forme";
import { estPersonnel } from "./editeur-ordre";

// Les programmes : les tiens d'abord, puis ceux du code. « Utiliser » le rend actif ; supprimer agit tout de suite, « Annuler »
// (toast) le recrée. Le programme actif ne se supprime pas : le refus du serveur est dit, avec le geste utile (en choisir un autre).

const SOURCE = "Séries par muscle et par semaine, une série indirecte compte pour moitié · Schoenfeld 2017, Pelland 2024";

interface ListeProgrammesProps {
  programmes: readonly Programme[];
  exercices: readonly Exercice[];
  actif: string | null;
}

function allerAuChoix() {
  document.querySelector<HTMLButtonElement>("[data-utiliser]")?.focus();
}

export function ListeProgrammes({ programmes, exercices, actif }: ListeProgrammesProps) {
  const router = useRouter();
  const [occupe, demarrer] = useTransition();
  const catalogue = useMemo(() => catalogueAvec(exercices), [exercices]);
  const perso = programmes.filter((p) => estPersonnel(p.id));
  const duCode = programmes.filter((p) => !estPersonnel(p.id));

  const utiliser = (id: string) =>
    demarrer(async () => {
      if (id !== actif) {
        const r = await choisirProgrammeActifAction(id);
        if (!r.ok) return void toast.error(r.error ?? "Échec");
      }
      router.push("/seance");
    });

  const retablir = async (programme: Programme) => {
    const r = await creerProgrammePersoAction(entreeDepuisProgramme(programme));
    if (r.ok) toast.success(`Programme rétabli : ${programme.nom}`);
    else toast.error(r.error ?? "Échec");
    router.refresh();
  };

  const supprimer = (programme: Programme) =>
    demarrer(async () => {
      const r = await supprimerProgrammePersoAction(programme.id);
      if (!r.ok) return void toast.error(r.error ?? "Échec", { action: programme.id === actif ? { label: "Utiliser un autre", onClick: allerAuChoix } : undefined });
      toast(`Programme supprimé : ${programme.nom}`, { duration: ENTRAINEMENT.ANNULER_SUPPRESSION_MS, action: { label: "Annuler", onClick: () => void retablir(programme) } });
      router.refresh();
    });

  const carte = (p: Programme) => (
    <CarteProgramme key={p.id} programme={p} exercices={exercices} catalogue={catalogue} actif={p.id === actif} personnel={estPersonnel(p.id)} occupe={occupe} onUtiliser={() => utiliser(p.id)} onSupprimer={() => supprimer(p)} />
  );

  return (
    <div className="programmes-liste cascade" aria-busy={occupe}>
      <section aria-labelledby="progs-perso" className="programmes-liste__groupe">
        <h2 id="progs-perso" className="libelle m-0">Tes programmes</h2>
        {perso.length === 0 ? (
          <EmptyState
            title="Aucun programme à toi"
            description="Tu n'en as pas encore créé : les programmes du code sont plus bas. Crée le tien, journée par journée, avec tes exercices."
            action={<Button asChild size="lg"><Link href="/seance/programme/nouveau">Créer un programme</Link></Button>}
          />
        ) : (
          <div className="programmes">{perso.map(carte)}</div>
        )}
      </section>
      <section aria-labelledby="progs-code" className="programmes-liste__groupe">
        <h2 id="progs-code" className="libelle m-0">Programmes du code</h2>
        <div className="programmes">{duCode.map(carte)}</div>
      </section>
      <p className="champ__aide programmes__source">{SOURCE}</p>
    </div>
  );
}
