import { sourcesCibles } from "@/components/profil/ApercuCibles";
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
    <>
      <CalculDeplie
        valeur={
          <span key={reste.kcal} className="apercu__chiffre">
            {nombre(Math.abs(reste.kcal))} <span className="unite">{reste.depasse ? "kcal au-dessus de la cible" : "kcal restantes"}</span>
          </span>
        }
        lignes={lignes}
        source={`${sourcesCibles(cibles.depenseMesuree)} Journal : Ciqual 2025 (Anses), Open Food Facts.`}
      />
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
    </>
  );
}
