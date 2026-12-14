"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { plusAncienJourChoisi } from "@/lib/training";

// La date de la séance : aujourd'hui, ou un jour passé noté après coup (la borne de saisie du serveur, moins une marge).

interface ChoixDateProps {
  date: string;
  aujourdHui: string;
}

export function ChoixDate({ date, aujourdHui }: ChoixDateProps) {
  const router = useRouter();
  const [attente, demarrer] = useTransition();
  const choisir = (jour: string) => {
    if (!jour) return;
    demarrer(() => router.push(jour === aujourdHui ? "/seance" : `/seance?date=${jour}`));
  };
  return (
    <div className="choix-date" aria-busy={attente}>
      <label className="libelle" htmlFor="date-seance">Date de la séance</label>
      <input
        id="date-seance"
        type="date"
        className="choix-date__champ"
        value={date}
        min={plusAncienJourChoisi(aujourdHui)}
        max={aujourdHui}
        onChange={(e) => choisir(e.target.value)}
      />
      {date === aujourdHui ? null : <p className="choix-date__note">Séance notée après coup : ses heures tombent ce jour-là.</p>}
    </div>
  );
}
