"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { saveProfilAction } from "@/app/onboarding/actions";
import { Button } from "@/components/ui/button";
import { calculerCibles, entreeDepuisProfil, jourCalendaire, nombre, type ProfilNutrition, type ReglageCible } from "@/lib/nutrition";
import { ApercuCibles } from "./ApercuCibles";
import { ChampsMesures } from "./ChampsMesures";
import { ChoixObjectif } from "./ChoixObjectif";
import { apercuReglage } from "./reglage";
import { profilDepuisSaisie, saisieDepuisProfil, type SaisieProfil } from "./saisie";

interface ProfilFormProps {
  initial: ProfilNutrition | null;
  timezone: string;
  suite: string;
  libelleBouton: string;
  // La cible réglée à la main du compte : l'aperçu la montre, la calculée à côté.
  reglage?: ReglageCible | null;
  // Réglages propres à l'écran Profil (cible à la main, tour de bras), entre les mesures et l'enregistrement.
  children?: ReactNode;
}

// Calcul de départ : chaque réglage recalcule les cibles sous les yeux, formule comprise.
export function ProfilForm({ initial, timezone, suite, libelleBouton, reglage = null, children }: ProfilFormProps) {
  const [saisie, setSaisie] = useState<SaisieProfil>(() => saisieDepuisProfil(initial));
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, startTransition] = useTransition();
  const router = useRouter();

  const profil = profilDepuisSaisie(saisie);
  const entree = profil ? entreeDepuisProfil(profil, jourCalendaire(timezone)) : null;
  const apercu = entree ? apercuReglage(calculerCibles(entree), reglage, entree) : null;
  const cibles = apercu?.cibles ?? null;

  const maj = <K extends keyof SaisieProfil>(cle: K, valeur: SaisieProfil[K]) => setSaisie((s) => ({ ...s, [cle]: valeur }));

  const enregistrer = () => {
    if (!profil) return;
    setErreur(null);
    startTransition(async () => {
      const r = await saveProfilAction(profil);
      if (!r.ok) return setErreur(r.error ?? "Échec de l'enregistrement");
      router.push(suite);
      router.refresh();
    });
  };

  return (
    <div className="profil">
      <div className="grid gap-5 cascade">
        <ChampsMesures saisie={saisie} maj={maj} />
        <ChoixObjectif saisie={saisie} maj={maj} />
        {children}
        {cibles ? (
          <div className="profil__resume">
            <a href="#apercu" className="profil__resume-lien">
              <span key={cibles.kcal} className="profil__resume-chiffre">
                {nombre(cibles.kcal)} <span className="unite">kcal</span>
              </span>
              <span className="libelle">le calcul</span>
            </a>
            <Button className="min-h-touch profil__resume-action" onClick={enregistrer} disabled={!profil || enCours}>
              {enCours ? "…" : "Enregistrer"}
            </Button>
          </div>
        ) : null}
      </div>
      <aside id="apercu" className="profil__apercu">
        {cibles ? (
          <ApercuCibles cibles={cibles} kcalJourDeSeance={apercu?.kcalJourDeSeance} ouvert />
        ) : (
          <div className="surface etat-vide">
            <p className="m-0 text-texte-2">Tes cibles apparaissent ici dès que sexe, naissance, taille, poids, activité et objectif sont remplis.</p>
          </div>
        )}
        {erreur ? <p className="text-sm text-alerte" role="alert">{erreur}</p> : null}
        <Button className="min-h-touch w-full" onClick={enregistrer} disabled={!profil || enCours}>
          {enCours ? "Enregistrement…" : libelleBouton}
        </Button>
      </aside>
    </div>
  );
}
