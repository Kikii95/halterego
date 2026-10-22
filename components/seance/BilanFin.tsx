import Link from "next/link";
import { nombre } from "@/lib/nutrition";
import type { Bilan, LigneBilan } from "@/lib/training";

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

const tonnage = (l: LigneBilan) => l.series.reduce((t, s) => t + s.chargeKg * s.reps, 0);

// Une ligne d'exercice : ses séries en chiffres (charge × répétitions), puis son tonnage en trace large, sur une échelle
// commune annoncée (0 → tonnage du plus gros exercice). Les barres par série, presque égales, ne disaient rien.
function LigneDetail({ ligne: l, tonnageMax, rang }: { ligne: LigneBilan; tonnageMax: number; rang: number }) {
  const t = tonnage(l);
  return (
    <li className={`bilan__ligne${l.record ? " bilan__ligne--record" : ""}`}>
      <div className="bilan__tete">
        <span className="bilan__nom">{l.nom}</span>
        <span className="libelle">{l.meilleureE1rm > 0 ? `e1RM ${nombre(l.meilleureE1rm, 1)} kg${l.record ? " · record" : ""}` : "—"}</span>
      </div>
      <ol className="bilan__barres" aria-label="Séries">
        {l.series.map((s, k) => (
          <li key={`${k}-${s.chargeKg}-${s.reps}`}>
            <span className="chiffre">{nombre(s.chargeKg, 2)}×{s.reps}</span>
          </li>
        ))}
      </ol>
      <div className="bilan__tonnage">
        <span className="chiffre">{nombre(t)} <span className="unite">kg</span></span>
        <span className="trace trace--fort" aria-hidden>
          <span className="trace__part" style={{ "--part": t / tonnageMax, "--i": rang } as React.CSSProperties} />
        </span>
      </div>
    </li>
  );
}

export function BilanDetail({ bilan }: { bilan: Bilan }) {
  const tonnageMax = Math.max(1, ...bilan.lignes.map(tonnage));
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
          <LigneDetail key={l.exerciceId} ligne={l} tonnageMax={tonnageMax} rang={i} />
        ))}
      </ul>
    </>
  );
}
