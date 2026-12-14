"use client";

import { useState, type CSSProperties } from "react";
import { initialeJour, libelleJour, MOT_ETAT, nomDeJournee, numeroDuJour, type JourDeLaSemaine } from "@/lib/training";
import type { JourneeOption } from "./ChoixPlanning";
import { PanneauJour } from "./PanneauJour";

// La bande de la semaine (lundi à dimanche) : faite, en cours, prévue, manquée ou repos. Un jour touché ouvre sa règle et,
// quand c'est possible, la séance de ce jour. Le jour affiché dans le carnet est repéré d'un filet.

interface BandeSemaineProps {
  bande: readonly JourDeLaSemaine[];
  programmeId: string;
  journees: readonly JourneeOption[];
  aujourdHui: string;
  jourAffiche: string;
}

export function BandeSemaine({ bande, programmeId, journees, aujourdHui, jourAffiche }: BandeSemaineProps) {
  const [ouvert, setOuvert] = useState<string | null>(null);
  const jourOuvert = bande.find((j) => j.jour === ouvert);
  const fermer = () => {
    setOuvert(null);
    if (ouvert) document.getElementById(`jour-${ouvert}`)?.focus();
  };

  return (
    <div className="semaine">
      <div role="group" aria-label="Semaine en cours" className="semaine__jours cascade">
        {bande.map((j, i) => {
          const nom = nomDeJournee(journees, j.prevu);
          return (
            <button
              key={j.jour}
              id={`jour-${j.jour}`}
              type="button"
              style={{ "--i": i } as CSSProperties}
              className={`jour jour--${j.etat}${j.estAujourdHui ? " jour--aujourdhui" : ""}${j.jour === jourAffiche ? " jour--affiche" : ""}`}
              aria-expanded={ouvert === j.jour}
              aria-controls="panneau-jour"
              aria-label={libelleJour(j, nom)}
              onClick={() => setOuvert(ouvert === j.jour ? null : j.jour)}
            >
              <span className="libelle" aria-hidden="true">{initialeJour(j.jourSemaine)}</span>
              <span className="jour__numero chiffre" aria-hidden="true">{numeroDuJour(j.jour)}</span>
              <span className={`jour__marque jour__marque--${j.etat}`} aria-hidden="true" />
              <span className="jour__nom" aria-hidden="true">{nom ?? MOT_ETAT[j.etat]}</span>
            </button>
          );
        })}
      </div>
      {jourOuvert ? <PanneauJour jour={jourOuvert} programmeId={programmeId} journees={journees} aujourdHui={aujourdHui} onFermer={fermer} /> : null}
    </div>
  );
}
