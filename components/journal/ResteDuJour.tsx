import { sourcesCibles } from "@/components/profil/ApercuCibles";
import { Cadran } from "@/components/signature/Cadran";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { JaugesMacros } from "@/components/signature/JaugesMacros";
import { arrondi, resteDuJour, type Nutriments } from "@/lib/foods";
import { nombre, type Cibles } from "@/lib/nutrition";

// Le chiffre de l'écran Aujourd'hui (HANDOFF) : les kcal restantes dans le cadran du jour, les macros portées par ses
// anneaux intérieurs (chaque anneau a sa légende au même trait), puis tout le calcul depuis le profil.

export function ResteDuJour({ cibles, mange, nbLignes }: { cibles: Cibles; mange: Nutriments; nbLignes: number }) {
  const reste = resteDuJour(cibles.kcal, mange, nbLignes);
  const m = arrondi(mange);
  // Le calcul de la cible, puis le journal juste après la ligne « Cible du jour » (les macros suivent).
  const i = cibles.etapes.findIndex((e) => e.nom === "Cible du jour") + 1;
  const lignes = i > 0 ? [...cibles.etapes.slice(0, i), ...reste.etapes.slice(1), ...cibles.etapes.slice(i)] : reste.etapes;
  const macros = [
    { nom: "Protéines", grammes: m.proteines, cible: cibles.proteinesG },
    { nom: "Glucides", grammes: m.glucides, cible: cibles.glucidesG },
    { nom: "Lipides", grammes: m.lipides, cible: cibles.lipidesG },
  ];
  return (
    <CalculDeplie
      visuel={
        <Cadran
          part={mange.kcal / cibles.kcal}
          macros={macros.map((x) => ({ nom: x.nom, part: x.grammes / x.cible }))}
          libelle={`${nombre(m.kcal)} kcal mangées sur ${nombre(cibles.kcal)}`}
        >
          <span key={reste.kcal} className="cadran__chiffre apercu__chiffre">{nombre(Math.abs(reste.kcal))}</span>
          <span className="cadran__unite">{reste.depasse ? "kcal au-dessus" : "kcal restantes"}</span>
        </Cadran>
      }
      valeur={
        <div className="jour">
          <dl className="jour__kcal">
            <div className="jour__item jour__item--signal"><dt><span className="jour__repere" aria-hidden />Mangé</dt><dd className="chiffre">{nombre(m.kcal)} <span className="unite">kcal</span></dd></div>
            <div className="jour__item"><dt>Cible</dt><dd className="chiffre">{nombre(cibles.kcal)} <span className="unite">kcal</span></dd></div>
          </dl>
          <dl className="jour__macros">
            {macros.map((x, k) => (
              <div key={x.nom} className={`jour__macro jour__macro--${k + 1}`}>
                <dt><span className="jour__repere" aria-hidden />{x.nom}</dt>
                <dd className="chiffre">{x.grammes} <span className="unite">/ {x.cible} g</span></dd>
              </div>
            ))}
          </dl>
        </div>
      }
      lignes={lignes}
      source={`${sourcesCibles(cibles.depenseMesuree)} Journal : Ciqual 2025 (Anses), Open Food Facts.`}
    />
  );
}

// Le détail des macros (bureau seulement : au pouce, le cadran les porte déjà).
export function MacrosDuJour({ cibles, mange }: { cibles: Cibles; mange: Nutriments }) {
  const m = arrondi(mange);
  return (
    <section className="surface aujourdhui__macros grid gap-4 p-5" data-lueur>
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
