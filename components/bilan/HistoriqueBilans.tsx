import { jourCourt, nombre } from "@/lib/nutrition";
import type { VueBilan } from "@/lib/server/services/bilan.service";

type BilanRecord = VueBilan["historique"][number];

// Les bilans passés, du plus récent au plus ancien : tendance, dépense retenue, cible.

export function HistoriqueBilans({ bilans }: { bilans: readonly BilanRecord[] }) {
  if (bilans.length === 0) return null;
  return (
    <section className="surface historique-bilans" data-lueur>
      <span className="libelle">Bilans passés</span>
      <table>
        <thead>
          <tr>
            <th scope="col">Dimanche</th>
            <th scope="col">Tendance</th>
            <th scope="col">Dépense</th>
            <th scope="col">Cible</th>
          </tr>
        </thead>
        <tbody>
          {bilans.map((b) => (
            <tr key={b.jour}>
              <th scope="row">
                {jourCourt(b.jour)}
                {b.semaineAllegee ? <span className="historique-bilans__allege"> · allégée</span> : null}
              </th>
              <td className="chiffre">{b.tendanceKg == null ? "—" : `${nombre(b.tendanceKg, 1)} kg`}</td>
              <td className="chiffre">
                {nombre(b.depenseRetenue)}
                {b.depenseMesuree == null ? <span className="historique-bilans__note"> non mesurée</span> : null}
              </td>
              <td className="chiffre">{nombre(b.kcal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
