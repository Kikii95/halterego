"use client";

import { ChampDate } from "./ChampDate";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PROFIL } from "@/core/constants";
import { LIBELLE_SEXE, type Sexe } from "@/lib/nutrition";
import { ChoixPastilles } from "./ChoixPastilles";
import type { SaisieProfil } from "./saisie";

type Maj = <K extends keyof SaisieProfil>(cle: K, valeur: SaisieProfil[K]) => void;

const SEXES = (Object.keys(LIBELLE_SEXE) as Sexe[]).map((s) => ({ valeur: s, nom: LIBELLE_SEXE[s] }));

interface ChampProps {
  id: keyof SaisieProfil;
  nom: string;
  unite: string;
  valeur: string;
  aide?: string;
  maj: Maj;
}

function ChampNombre({ id, nom, unite, valeur, aide, maj }: ChampProps) {
  return (
    <div className="champ">
      <Label htmlFor={`profil-${id}`}>{nom}</Label>
      <div className="champ__saisie">
        <Input id={`profil-${id}`} inputMode="decimal" autoComplete="off" value={valeur} onChange={(e) => maj(id, e.target.value)} />
        <span className="unite">{unite}</span>
      </div>
      {aide ? <p className="champ__aide">{aide}</p> : null}
    </div>
  );
}

export function ChampsMesures({ saisie, maj }: { saisie: SaisieProfil; maj: Maj }) {
  return (
    <section className="surface groupe" data-lueur>
      <ChoixPastilles nom="sexe" legende="Sexe" options={SEXES} valeur={saisie.sexe} onChange={(v) => maj("sexe", v)} />
      <div className="groupe__champs">
        <div className="champ">
          <Label htmlFor="profil-naissance">Date de naissance</Label>
          <ChampDate id="profil-naissance" valeur={saisie.naissance} onChange={(iso) => maj("naissance", iso)} />
        </div>
        <ChampNombre id="tailleCm" nom="Taille" unite="cm" valeur={saisie.tailleCm} maj={maj} />
        <ChampNombre id="poidsKg" nom="Poids" unite="kg" valeur={saisie.poidsKg} maj={maj} />
        <ChampNombre
          id="masseGrassePct"
          nom="Masse grasse"
          unite="%"
          valeur={saisie.masseGrassePct}
          aide={`Facultatif (${PROFIL.MASSE_GRASSE_MIN_PCT} à ${PROFIL.MASSE_GRASSE_MAX_PCT} %). Connue, elle passe le calcul sur Cunningham.`}
          maj={maj}
        />
      </div>
    </section>
  );
}
