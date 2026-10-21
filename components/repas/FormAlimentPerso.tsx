"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { creerAlimentAction } from "@/app/(app)/repas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NUTRITION } from "@/core/constants";
import { nombre } from "@/lib/nutrition";

// Ton aliment : nom et valeurs pour 100 g, lues sur l'étiquette. L'énergie recalculée depuis les macros
// (4 / 4 / 9 kcal par gramme) signale une faute de frappe avant qu'elle n'entre dans le journal.

const CHAMPS = [
  { id: "kcal", nom: "Énergie", unite: "kcal" },
  { id: "proteines", nom: "Protéines", unite: "g" },
  { id: "glucides", nom: "Glucides", unite: "g" },
  { id: "lipides", nom: "Lipides", unite: "g" },
  { id: "portionG", nom: "Portion (facultatif)", unite: "g" },
] as const;

type Cle = (typeof CHAMPS)[number]["id"];

const lire = (v: string): number | null => (v.trim() === "" ? null : Number(v.replace(",", ".")));

export function FormAlimentPerso({ nomInitial }: { nomInitial: string }) {
  const router = useRouter();
  const [nom, setNom] = useState(nomInitial);
  const [valeurs, setValeurs] = useState<Record<Cle, string>>({ kcal: "", proteines: "", glucides: "", lipides: "", portionG: "" });
  const [enCours, demarrer] = useTransition();
  const k = NUTRITION.KCAL_PAR_G;
  const macros = (lire(valeurs.proteines) ?? 0) * k.PROTEINES + (lire(valeurs.glucides) ?? 0) * k.GLUCIDES + (lire(valeurs.lipides) ?? 0) * k.LIPIDES;

  const envoyer = () =>
    demarrer(async () => {
      const saisie = { nom, kcal: lire(valeurs.kcal), proteines: lire(valeurs.proteines), glucides: lire(valeurs.glucides), lipides: lire(valeurs.lipides), portionG: lire(valeurs.portionG) };
      const r = await creerAlimentAction(saisie);
      if (!r.ok || !r.data) return void toast.error(r.error ?? "Échec");
      router.push(`/repas?aliment=perso:${r.data.ref}`);
    });

  return (
    <form
      className="surface groupe"
      data-lueur
      onSubmit={(e) => {
        e.preventDefault();
        envoyer();
      }}
    >
      <div className="champ">
        <Label htmlFor="aliment-nom">Nom</Label>
        <Input id="aliment-nom" value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="off" required />
      </div>
      <p className="libelle m-0">Pour 100 g, comme sur l&apos;étiquette</p>
      <div className="groupe__champs">
        {CHAMPS.map((c) => (
          <div key={c.id} className="champ">
            <Label htmlFor={`aliment-${c.id}`}>{c.nom}</Label>
            <div className="champ__saisie">
              <Input id={`aliment-${c.id}`} inputMode="decimal" autoComplete="off" value={valeurs[c.id]} onChange={(e) => setValeurs({ ...valeurs, [c.id]: e.target.value })} />
              <span className="unite">{c.unite}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="champ__aide">
        {macros > 0
          ? <>Les macros saisies font {nombre(macros)}&nbsp;kcal pour 100&nbsp;g (4 / 4 / 9&nbsp;kcal par gramme). Un écart de quelques kcal vient des fibres ou de l&apos;arrondi.</>
          : <>Recopie l&apos;étiquette : l&apos;énergie sera contrôlée contre les macros (4 / 4 / 9&nbsp;kcal par gramme).</>}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" size="lg" disabled={enCours}>
          Créer et doser
        </Button>
      </div>
    </form>
  );
}
