import type { EntreeSommaire } from "@/lib/etudes/types";
import { BoutonToutDeplier } from "./OutilsEtudes";

// Le sommaire : une pastille par bloc de la page. Au téléphone, les libellés courts ; dès 64 em, le sommaire reste collé à gauche.
export function SommaireEtudes({ entrees }: { entrees: readonly EntreeSommaire[] }) {
  return (
    <nav className="sommaire" aria-label="Sommaire des études">
      <p className="libelle">Sommaire</p>
      <ol className="sommaire__liste">
        {entrees.map((e) => (
          <li key={e.id}>
            <a href={e.href} className="sommaire__lien">
              <span className="sommaire__court">{e.court}</span>
              <span className="sommaire__long">{e.libelle}</span>
            </a>
          </li>
        ))}
      </ol>
      <BoutonToutDeplier />
    </nav>
  );
}
