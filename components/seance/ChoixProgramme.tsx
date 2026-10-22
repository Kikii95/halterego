"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { choisirProgrammeAction } from "@/app/(app)/seance/actions";
import { Button } from "@/components/ui/button";
import { ENTRAINEMENT } from "@/core/constants";
import { nombre } from "@/lib/nutrition";
import { LIBELLE_MUSCLE, PROGRAMMES, exercice, volumeHebdo, type Muscle, type Programme } from "@/lib/training";

// Les trois programmes, côte à côte : rythme, journées, et le volume par muscle qui les justifie.

const { MIN, MAX } = ENTRAINEMENT.VOLUME_CIBLE_SERIES;
// Échelle de la jauge de volume : la zone cible (10 à 20 séries) en occupe le milieu.
const ECHELLE_SERIES = MAX + MIN / 2;

const MUSCLES_SUIVIS: Muscle[] = ["pectoraux", "dos", "epaules", "quadriceps", "ischios", "fessiers", "biceps", "triceps"];

function CarteProgramme({ prog, actif, enCours, onChoisir }: { prog: Programme; actif: boolean; enCours: boolean; onChoisir: () => void }) {
  const volume = volumeHebdo(prog);
  return (
    <article className={`surface programme${actif ? " programme--actif" : ""}`} data-lueur>
      <header className="grid gap-1.5">
        <span className="libelle">{prog.seancesParSemaine} séances par semaine{actif ? " · suivi" : ""}</span>
        <h2 className="programme__nom">{prog.nom}</h2>
        <p className="programme__description">{prog.description}</p>
      </header>
      <ul className="programme__jours">
        {prog.jours.map((j) => (
          <li key={j.id}>
            <span className="programme__jour">{j.nom}</span>
            <span className="programme__exos">{j.creneaux.map((c) => exercice(c.exerciceId)?.nom).join(" · ")}</span>
          </li>
        ))}
      </ul>
      <dl className="programme__volume" aria-label="Séries par muscle et par semaine">
        {MUSCLES_SUIVIS.map((m) => (
          <div key={m} className={(volume[m] ?? 0) >= MIN && (volume[m] ?? 0) <= MAX ? "volume volume--cible" : "volume"}>
            <dt>{LIBELLE_MUSCLE[m]}</dt>
            <dd className="chiffre">{nombre(volume[m] ?? 0, 1)}</dd>
            <span className="volume__rail" aria-hidden style={{ "--part": Math.min(1, (volume[m] ?? 0) / ECHELLE_SERIES) } as React.CSSProperties} />
          </div>
        ))}
      </dl>
      <Button size="lg" variant={actif ? "outline" : "default"} disabled={enCours} onClick={onChoisir}>
        {actif ? "Continuer ce programme" : "Suivre ce programme"}
      </Button>
    </article>
  );
}

export function ChoixProgramme({ actif }: { actif: string | null }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const choisir = (id: string) =>
    demarrer(async () => {
      if (id !== actif) {
        const r = await choisirProgrammeAction(id);
        if (!r.ok) {
          toast.error(r.error ?? "Échec");
          return;
        }
      }
      router.push("/seance");
    });
  return (
    <div className="programmes cascade">
      {PROGRAMMES.map((p) => (
        <CarteProgramme key={p.id} prog={p} actif={p.id === actif} enCours={enCours} onChoisir={() => choisir(p.id)} />
      ))}
      <p className="libelle programmes__source">
        Séries par muscle et par semaine, une série indirecte compte pour moitié · Schoenfeld 2017, Pelland 2024
      </p>
    </div>
  );
}
