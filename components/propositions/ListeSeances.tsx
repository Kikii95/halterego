import Link from "next/link";
import { Picto } from "@/components/signature/Picto";
import { chiffresFiche, lienFiche, sousTitre } from "@/lib/propositions/ecran";
import type { Fiche } from "@/lib/propositions/fiche";

// Une ligne par séance : titre, pour qui et durée, exercices et séries. Toute la ligne est le lien vers la fiche.

export function ListeSeances({ fiches }: { fiches: readonly Fiche[] }) {
  return (
    <ol className="surface proposees" aria-label="Séances à proposer, la plus récente d'abord">
      {fiches.map((f) => {
        const sous = sousTitre(f);
        return (
          <li key={f.id} className="proposees__item">
            <Link href={lienFiche(f.id)} className="proposees__ligne">
              <span className="proposees__texte">
                <span className="proposees__titre">{f.titre}</span>
                {sous ? <span className="proposees__sous">{sous}</span> : null}
              </span>
              <span className="proposees__comptes chiffre">{chiffresFiche(f) || "–"}</span>
              <Picto nom="chevron" className="proposees__chevron" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
