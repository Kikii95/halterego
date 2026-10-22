import { sourcesCibles } from "@/components/profil/ApercuCibles";
import { Cadran } from "@/components/signature/Cadran";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { JaugesMacros } from "@/components/signature/JaugesMacros";
import { arrondi, resteDuJour, type Nutriments } from "@/lib/foods";
import { nombre, type Cibles } from "@/lib/nutrition";

// Le chiffre de l'écran Aujourd'hui (HANDOFF) : les kcal restantes, avec tout le calcul depuis le profil,
// puis les macros du jour face à leurs cibles.

export function ResteDuJour({ cibles, mange, nbLignes }: { cibles: Cibles; mange: Nutriments; nbLignes: number }) {
  const reste = resteDuJour(cibles.kcal, mange, nbLignes);
  const m = arrondi(mange);
  // Le calcul de la cible, puis le journal juste après la ligne « Cible du jour » (les macros suivent).
  const i = cibles.etapes.findIndex((e) => e.nom === "Cible du jour") + 1;
  const lignes = i > 0 ? [...cibles.etapes.slice(0, i), ...reste.etapes.slice(1), ...cibles.etapes.slice(i)] : reste.etapes;
  return (
    <CalculDeplie
      visuel={
        <Cadran part={mange.kcal / cibles.kcal} libelle={`${nombre(m.kcal)} kcal mangées sur ${nombre(cibles.kcal)}`}>
          <span key={reste.kcal} className="cadran__chiffre apercu__chiffre">{nombre(Math.abs(reste.kcal))}</span>
          <span className="cadran__unite">{reste.depasse ? "kcal au-dessus de la cible" : "kcal restantes"}</span>
        </Cadran>
      }
      valeur={
        <dl className="lecture m-0">
          <div className="lecture__ligne"><dt>Mangé</dt><dd className="lecture__valeur m-0">{nombre(m.kcal)} kcal</dd></div>
          <div className="lecture__ligne"><dt>Cible du jour</dt><dd className="lecture__valeur m-0">{nombre(cibles.kcal)} kcal</dd></div>
          <div className="lecture__ligne"><dt>Lignes notées</dt><dd className="lecture__valeur m-0">{nbLignes}</dd></div>
        </dl>
      }
      lignes={lignes}
      source={`${sourcesCibles(cibles.depenseMesuree)} Journal : Ciqual 2025 (Anses), Open Food Facts.`}
    />
  );
}

// Les macros du jour face à leurs cibles (colonne de droite au bureau, sous le cadran au pouce).
export function MacrosDuJour({ cibles, mange }: { cibles: Cibles; mange: Nutriments }) {
  const m = arrondi(mange);
  return (
    <section className="surface grid gap-4 p-5" data-lueur>
      <span className="libelle">Macros du jour</span>
      <JaugesMacros
        apports={[
          { macro: "proteines", grammes: m.proteines, cible: cibles.proteinesG },
          { macro: "glucides", grammes: m.glucides, cible: cibles.glucidesG },
          { macro: "lipides", grammes: m.lipides, cible: cibles.lipidesG },
        ]}
      />
    </section>
  );
}
