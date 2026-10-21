import Link from "next/link";
import { nombre } from "@/lib/nutrition";
import type { Bilan } from "@/lib/training";

// Fin de séance : la durée en grand, puis séries, charge totale et records d'e1RM, exercice par exercice.

export function BilanFin({ bilan, titre, enAttente }: { bilan: Bilan; titre: string; enAttente: number }) {
  return (
    <div className="bilan cascade">
      <header className="grid gap-2">
        <span className="libelle">Séance terminée · {titre}</span>
        <p className="charge-geante m-0">
          {bilan.dureeMin}<span className="unite">min</span>
        </p>
      </header>
      <BilanDetail bilan={bilan} />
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

export function BilanDetail({ bilan }: { bilan: Bilan }) {
  return (
    <>
      <dl className="surface bilan__chiffres" data-lueur>
        <div><dt className="libelle">Séries</dt><dd className="grand-chiffre">{bilan.nbSeries}</dd></div>
        <div><dt className="libelle">Charge totale</dt><dd className="grand-chiffre">{nombre(bilan.tonnageKg)}<span className="unite">kg</span></dd></div>
        <div><dt className="libelle">Records</dt><dd className={`grand-chiffre${bilan.records > 0 ? " bilan__records" : ""}`}>{bilan.records}</dd></div>
      </dl>
      <ul className="surface bilan__lignes">
        {bilan.lignes.map((l) => (
          <li key={l.exerciceId} className={`bilan__ligne${l.record ? " bilan__ligne--record" : ""}`}>
            <span className="bilan__nom">{l.nom}</span>
            <span className="chiffre bilan__series">{l.series.map((s) => `${nombre(s.chargeKg, 2)}×${s.reps}`).join("  ")}</span>
            <span className="libelle">{l.meilleureE1rm > 0 ? `e1RM ${nombre(l.meilleureE1rm, 1)} kg${l.record ? " · record" : ""}` : "—"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
