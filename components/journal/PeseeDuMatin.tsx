"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { enregistrerPeseeAction } from "@/app/(app)/repas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nombre } from "@/lib/nutrition";

// La pesée du matin (DA § 0) : un seul champ, facultative, rien ne culpabilise. Notée, elle se corrige d'un geste.

interface PeseeDuMatinProps {
  jour: string;
  peseeKg: number | null;
  suggestionKg: number | null;
}

export function PeseeDuMatin({ jour, peseeKg, suggestionKg }: PeseeDuMatinProps) {
  const [edition, setEdition] = useState(peseeKg == null);
  const [saisie, setSaisie] = useState("");
  const [enCours, demarrer] = useTransition();
  const valeur = Number(saisie.replace(",", "."));

  const noter = () =>
    demarrer(async () => {
      const r = await enregistrerPeseeAction(jour, valeur);
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      setEdition(false);
      setSaisie("");
    });

  if (!edition && peseeKg != null) {
    return (
      <section className="surface pesee" data-lueur>
        <span className="libelle">Pesée du matin</span>
        <p className="pesee__valeur">
          <span className="grand-chiffre">{nombre(peseeKg, 1)}</span> <span className="unite">kg</span>
        </p>
        <button type="button" className="calcul__bouton" onClick={() => setEdition(true)}>
          Corriger
        </button>
      </section>
    );
  }
  return (
    <form
      className="surface pesee"
      data-lueur
      onSubmit={(e) => {
        e.preventDefault();
        if (saisie.trim() !== "" && Number.isFinite(valeur)) noter();
      }}
    >
      <label htmlFor="pesee-kg" className="libelle">
        Pesée du matin · facultative
      </label>
      <div className="champ__saisie pesee__champ">
        <Input
          id="pesee-kg"
          inputMode="decimal"
          autoComplete="off"
          placeholder={suggestionKg != null ? nombre(suggestionKg, 1) : "kg"}
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
        />
        <span className="unite">kg</span>
      </div>
      <Button type="submit" variant="outline" disabled={enCours || saisie.trim() === ""}>
        Noter
      </Button>
    </form>
  );
}
