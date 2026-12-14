import Link from "next/link";
import { nombre } from "@/lib/nutrition";
import type { Bilan } from "@/lib/training";
import { LigneBilanSeance, tonnageMaxDe } from "./LigneBilanSeance";

// Fin de séance : la durée en grand, puis séries, charge totale et records d'e1RM, exercice par exercice.

export function BilanFin({ bilan, titre, notes, enAttente }: { bilan: Bilan; titre: string; notes: string; enAttente: number }) {
  return (
    <div className="bilan cascade">
      <header className="grid gap-2">
        <span className="libelle">Séance terminée · {titre}</span>
        <p className="charge-geante m-0">
          {bilan.dureeMin}<span className="unite">min</span>
        </p>
      </header>
      <BilanDetail bilan={bilan} notes={notes} />
      <p className="libelle m-0" role="status">
        {enAttente > 0 ? `${enAttente} saisie${enAttente > 1 ? "s" : ""} en attente du réseau, envoi automatique` : "Tout est enregistré"}
      </p>
      <nav className="bilan__suite">
        <Link href="/seance/historique" className="calcul__bouton avant__lien">Historique</Link>
        <Link href="/" className="calcul__bouton avant__lien">Aujourd'hui</Link>
      </nav>
    </div>
  );
}

export function BilanDetail({ bilan, notes = null }: { bilan: Bilan; notes?: string | null }) {
  const tonnageMax = tonnageMaxDe(bilan.lignes);
  return (
    <>
      <dl className="surface bilan__chiffres" data-lueur>
        <div><dt className="libelle">Séries</dt><dd className="grand-chiffre">{bilan.nbSeries}</dd></div>
        <div><dt className="libelle">Charge totale</dt><dd className="grand-chiffre">{nombre(bilan.tonnageKg)}<span className="unite">kg</span></dd></div>
        <div><dt className="libelle">Records</dt><dd className={`grand-chiffre${bilan.records > 0 ? " bilan__records" : ""}`}>{bilan.records}</dd></div>
      </dl>
      <ul className="surface bilan__lignes">
        <li className="bilan__echelle libelle" aria-hidden>
          <span>Séries · charge × reps</span>
          <span>Tonnage · échelle 0 → {nombre(tonnageMax)} kg</span>
        </li>
        {bilan.lignes.map((l, i) => (
          <LigneBilanSeance key={`${i}-${l.exerciceId}`} ligne={l} tonnageMax={tonnageMax} rang={i} />
        ))}
      </ul>
      {notes?.trim() ? (
        <section className="surface bilan__notes" aria-label="Notes de la séance">
          <span className="libelle">Notes de séance</span>
          <p className="bilan__notes-texte">{notes}</p>
        </section>
      ) : null}
    </>
  );
}
