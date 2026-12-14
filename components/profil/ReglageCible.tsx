"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { reglerCibleAction, revenirAuCalculAction } from "@/app/(app)/bilan/actions";
import { Button } from "@/components/ui/button";
import { REGLAGE_CIBLE, TOAST } from "@/core/constants";
import { nombre, type ReglageCible } from "@/lib/nutrition";
import { ChampReglage } from "./ChampReglage";
import { MENTION_MANUELLE } from "./mention-cible";
import { brouillonDepuisReglage, estReglee, verifierCible } from "./reglage";

// La cible calorique : calculée par défaut (profil, rythme, dépense mesurée), réglable à la main. À la main, un bonus s'ajoute
// les jours de séance ; il ne vaut qu'ici, car la dépense mesurée de la cible calculée compte déjà les jours d'entraînement.
// « Revenir au calcul » est le seul geste qui retire le réglage ; il s'annule dans le toast.

interface ReglageCibleProps {
  reglage: ReglageCible;
  cibleCalculeeKcal: number;
}

export function ReglageCible({ reglage, cibleCalculeeKcal }: ReglageCibleProps) {
  const manuelle = estReglee(reglage);
  const [ouvert, setOuvert] = useState(manuelle);
  const [b, setB] = useState(() => (manuelle ? brouillonDepuisReglage(reglage) : { kcal: String(cibleCalculeeKcal), proteines: "", bonus: "" }));
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const maj = (cle: keyof typeof b, valeur: string) => setB((x) => ({ ...x, [cle]: valeur }));

  const enregistrer = () => {
    const v = verifierCible(b);
    if (!v.ok) return setErreur(v.erreur);
    setErreur(null);
    demarrer(async () => {
      const r = await reglerCibleAction(v.saisie);
      if (!r.ok) return void setErreur(r.error ?? "Échec de l'enregistrement");
      toast.success("Cible réglée à la main");
    });
  };

  const remettre = async () => {
    const r = await reglerCibleAction(reglage);
    if (!r.ok) toast.error(r.error ?? "Échec");
  };

  const revenir = () =>
    demarrer(async () => {
      const r = await revenirAuCalculAction();
      if (!r.ok) return void toast.error(r.error ?? "Échec");
      setOuvert(false);
      toast("Cible de nouveau calculée", { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: () => void remettre() } });
    });

  return (
    <section id={REGLAGE_CIBLE.ID} className="surface groupe scroll-mt-4" data-lueur aria-label="Cible calorique">
      <div className="grid gap-2">
        <span className="libelle">Cible calorique</span>
        <p className={manuelle ? "mention-cible" : "m-0 text-texte-2"}>
          {manuelle
            ? `Cible ${MENTION_MANUELLE}. Calculée : ${nombre(cibleCalculeeKcal)} kcal, non appliquée.`
            : `Calculée depuis ton profil : ${nombre(cibleCalculeeKcal)} kcal par jour. Tu peux la régler à la main.`}
        </p>
      </div>
      {ouvert ? (
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            enregistrer();
          }}
        >
          <div className="groupe__champs">
            <ChampReglage id="cible-kcal" nom="Cible du jour" unite="kcal" valeur={b.kcal} onChange={(v) => maj("kcal", v)} />
            <ChampReglage id="cible-proteines" nom="Protéines" unite="g" valeur={b.proteines} aide="Vide : calculées." onChange={(v) => maj("proteines", v)} />
            <ChampReglage
              id="cible-bonus"
              nom="Bonus jour de séance"
              unite="kcal"
              valeur={b.bonus}
              desactive={b.kcal.trim() === ""}
              aide="Ajouté les jours où tu t'entraînes (séance notée ou prévue)."
              onChange={(v) => maj("bonus", v)}
            />
          </div>
          {erreur ? <p className="champ__erreur" role="alert">{erreur}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="outline" size="lg" disabled={enCours}>
              Enregistrer
            </Button>
            {manuelle ? (
              <Button type="button" variant="outline" size="lg" disabled={enCours} onClick={revenir}>
                Revenir au calcul
              </Button>
            ) : (
              <Button type="button" variant="ghost" size="lg" onClick={() => setOuvert(false)}>
                Annuler
              </Button>
            )}
          </div>
        </form>
      ) : (
        <Button type="button" variant="outline" size="lg" className="justify-self-start" onClick={() => setOuvert(true)}>
          Régler à la main
        </Button>
      )}
    </section>
  );
}
