"use client";

import { NUTRITION } from "@/core/constants";
import { LIBELLE_ACTIVITE, LIBELLE_OBJECTIF, signe, type Activite, type Objectif } from "@/lib/nutrition";
import { ChoixPastilles } from "./ChoixPastilles";
import type { SaisieProfil } from "./saisie";

type Maj = <K extends keyof SaisieProfil>(cle: K, valeur: SaisieProfil[K]) => void;

const ACTIVITES = (Object.keys(LIBELLE_ACTIVITE) as Activite[]).map((a) => ({ valeur: a, ...LIBELLE_ACTIVITE[a] }));
const OBJECTIFS = (Object.keys(LIBELLE_OBJECTIF) as Objectif[]).map((o) => ({ valeur: o, ...LIBELLE_OBJECTIF[o] }));
const ALLURES = ["Doux", "Standard", "Rapide"] as const;

function rythmes(objectif: Objectif) {
  return NUTRITION.RYTHMES_PROPOSES_PCT[objectif].map((pct, i) => ({
    valeur: String(pct),
    nom: ALLURES[i] ?? "",
    detail: `${signe(pct, 2)} % du poids par semaine`,
  }));
}

export function ChoixObjectif({ saisie, maj }: { saisie: SaisieProfil; maj: Maj }) {
  const objectif = saisie.objectif;
  const rythmeAffiche = saisie.rythmePctSemaine ?? (objectif ? NUTRITION.RYTHME_DEFAUT_PCT[objectif] : null);
  const choisirObjectif = (o: Objectif) => {
    maj("objectif", o);
    maj("rythmePctSemaine", null);
  };
  return (
    <section className="surface groupe" data-lueur>
      <ChoixPastilles nom="activite" legende="Activité" options={ACTIVITES} valeur={saisie.activite} onChange={(v) => maj("activite", v)} />
      <ChoixPastilles nom="objectif" legende="Objectif" options={OBJECTIFS} valeur={objectif} onChange={choisirObjectif} />
      {objectif && objectif !== "maintien" ? (
        <ChoixPastilles
          nom="rythme"
          legende="Rythme"
          options={rythmes(objectif)}
          valeur={rythmeAffiche == null ? null : String(rythmeAffiche)}
          onChange={(v) => maj("rythmePctSemaine", Number(v))}
        />
      ) : null}
    </section>
  );
}
