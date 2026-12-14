"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { JOURNAL } from "@/core/constants";
import { LIBELLE_REPAS, REPAS, type LigneJournal, type Repas } from "@/lib/foods";
import { ChampMacro } from "./ChampMacro";
import { BROUILLON_VIDE, brouillonDepuisLigne, verifierRepasLibre, type RepasLibreEnvoye } from "./repas-libre";

// Un repas sans aliment ni quantité : un nom, des kcal, des protéines, le repas où il tombe. Glucides et lipides facultatifs :
// laissés vides (jamais 0), les totaux les marquent « au moins ». Sert à l'ajout (ligne absente) et à la modification d'une ligne libre.

interface AjoutLibreProps {
  repas: Repas;
  ligne?: LigneJournal;
  onEnregistrer: (saisie: RepasLibreEnvoye) => void;
  onAnnuler: () => void;
  onRetirer?: () => void;
}

export function AjoutLibre({ repas, ligne, onEnregistrer, onAnnuler, onRetirer }: AjoutLibreProps) {
  const [b, setB] = useState(() => (ligne ? brouillonDepuisLigne(ligne) : BROUILLON_VIDE(repas)));
  const [erreur, setErreur] = useState<string | null>(null);
  const id = ligne ? `libre-${ligne.id}` : "libre-nouveau";
  const maj = (cle: "nom" | "kcal" | "proteines" | "glucides" | "lipides", valeur: string) => setB((x) => ({ ...x, [cle]: valeur }));

  const envoyer = () => {
    const v = verifierRepasLibre(b);
    if (!v.ok) return setErreur(v.erreur);
    setErreur(null);
    onEnregistrer(v.saisie);
  };

  return (
    <form
      className={ligne ? "editeur-ligne" : "surface ajout"}
      data-lueur={ligne ? undefined : true}
      aria-label={ligne ? `Corriger ${ligne.nom}` : "Ajouter un repas libre"}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        envoyer();
      }}
    >
      {ligne ? null : <span className="libelle">Repas libre</span>}
      <div className="champ">
        <Label htmlFor={`${id}-nom`}>Nom</Label>
        <Input id={`${id}-nom`} value={b.nom} maxLength={JOURNAL.NOM_MAX} autoComplete="off" onChange={(e) => maj("nom", e.target.value)} autoFocus={!ligne} />
      </div>
      <div className="groupe__champs">
        <div className="champ">
          <Label htmlFor={`${id}-kcal`}>Énergie</Label>
          <div className="champ__saisie">
            <Input id={`${id}-kcal`} inputMode="decimal" autoComplete="off" value={b.kcal} onChange={(e) => maj("kcal", e.target.value)} />
            <span className="unite">kcal</span>
          </div>
        </div>
        <div className="champ">
          <Label htmlFor={`${id}-proteines`}>Protéines</Label>
          <div className="champ__saisie">
            <Input id={`${id}-proteines`} inputMode="decimal" autoComplete="off" value={b.proteines} onChange={(e) => maj("proteines", e.target.value)} />
            <span className="unite">g</span>
          </div>
        </div>
      </div>
      <div className="groupe__champs">
        <ChampMacro id={`${id}-glucides`} libelle="Glucides" valeur={b.glucides} onChange={(v) => maj("glucides", v)} />
        <ChampMacro id={`${id}-lipides`} libelle="Lipides" valeur={b.lipides} onChange={(v) => maj("lipides", v)} />
      </div>
      <div className="ajout__rapides" role="group" aria-label="Repas">
        {REPAS.map((r) => (
          <button key={r} type="button" className="pastille-quantite" aria-pressed={r === b.repas} onClick={() => setB((x) => ({ ...x, repas: r }))}>
            {LIBELLE_REPAS[r]}
          </button>
        ))}
      </div>
      <p className="champ__aide">Glucides et lipides facultatifs : laissés vides, les totaux les comptent comme « au moins ».</p>
      {erreur ? <p className="champ__erreur" role="alert">{erreur}</p> : null}
      <div className={onRetirer ? "editeur-ligne__actions" : "ajout__actions"}>
        {onRetirer ? (
          <Button type="button" variant="destructive" onClick={onRetirer}>
            Retirer
          </Button>
        ) : null}
        <Button type="button" variant="outline" size={ligne ? "default" : "lg"} onClick={onAnnuler}>
          Annuler
        </Button>
        <Button type="submit" size={ligne ? "default" : "lg"}>
          {ligne ? "Enregistrer" : "Ajouter"}
        </Button>
      </div>
    </form>
  );
}
