"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { masque, versFr, versIso } from "@/components/profil/date-fr";
import { plusAncienJourChoisi } from "@/lib/training";

// La date de la séance : aujourd'hui, ou un jour passé noté après coup (la borne de saisie du serveur, moins une marge).
// Champ maison au format français JJ/MM/AAAA, en mono ; le sélecteur natif suit la langue du navigateur (12/14/2026).
// Dans l'adresse et côté serveur, la date reste ISO (AAAA-MM-JJ).

interface ChoixDateProps {
  date: string;
  aujourdHui: string;
}

const LONGUEUR_DATE_FR = 10;

function erreurDate(texte: string, plancher: string, aujourdHui: string): string | null {
  if (texte.length < LONGUEUR_DATE_FR) return null;
  const iso = versIso(texte);
  if (!iso) return "Cette date n'existe pas.";
  if (iso < plancher || iso > aujourdHui) return `Choisis un jour entre le ${versFr(plancher)} et aujourd'hui.`;
  return null;
}

export function ChoixDate({ date, aujourdHui }: ChoixDateProps) {
  const router = useRouter();
  const [attente, demarrer] = useTransition();
  const [texte, setTexte] = useState(() => versFr(date));
  const [dateVue, setDateVue] = useState(date);
  if (dateVue !== date) {
    setDateVue(date);
    setTexte(versFr(date));
  }
  const plancher = plusAncienJourChoisi(aujourdHui);
  const erreur = erreurDate(texte, plancher, aujourdHui);
  const saisir = (brut: string) => {
    const t = masque(brut);
    setTexte(t);
    const iso = versIso(t);
    if (!iso || erreurDate(t, plancher, aujourdHui) || iso === date) return;
    demarrer(() => router.push(iso === aujourdHui ? "/seance" : `/seance?date=${iso}`));
  };
  return (
    <div className="choix-date" aria-busy={attente}>
      <label className="libelle" htmlFor="date-seance">Date de la séance</label>
      <input
        id="date-seance"
        inputMode="numeric"
        autoComplete="off"
        placeholder="JJ/MM/AAAA"
        className="choix-date__champ"
        value={texte}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? "date-seance-erreur" : undefined}
        onChange={(e) => saisir(e.target.value)}
      />
      {erreur ? (
        <p id="date-seance-erreur" role="alert" className="choix-date__note choix-date__note--erreur">{erreur}</p>
      ) : null}
      {date === aujourdHui ? null : <p className="choix-date__note">Séance notée après coup : ses heures tombent ce jour-là.</p>}
    </div>
  );
}
