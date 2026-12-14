import { sourcesCibles } from "@/components/profil/ApercuCibles";
import { LienCible } from "@/components/profil/LienCible";
import { etapesAvecCalculee, lectureCalculee, mentionCible } from "@/components/profil/mention-cible";
import { MENTION_MACROS_PARTIELLES, lectureMacro } from "@/components/repas/repas-libre";
import { Cadran } from "@/components/signature/Cadran";
import { CalculDeplie } from "@/components/signature/CalculDeplie";
import { arrondi, resteDuJour, type Nutriments } from "@/lib/foods";
import { nombre, type CibleDuJour } from "@/lib/nutrition";

// Le chiffre de l'écran Aujourd'hui (HANDOFF) : les kcal restantes dans le cadran du jour, les macros portées par ses
// anneaux intérieurs (chaque anneau a sa légende au même trait), puis tout le calcul depuis le profil.
// Réglée à la main, la cible le dit, et le calcul déplié garde la cible calculée à côté, non appliquée.
// `partiel` : une ligne libre sans glucides ou sans lipides, les deux totaux sont des minimums.

interface ResteDuJourProps {
  cibles: CibleDuJour;
  mange: Nutriments;
  nbLignes: number;
  partiel?: boolean;
}

export function ResteDuJour({ cibles, mange, nbLignes, partiel = false }: ResteDuJourProps) {
  const reste = resteDuJour(cibles.kcal, mange, nbLignes);
  const m = arrondi(mange);
  // Le calcul de la cible, puis le journal juste après la ligne « Cible du jour » (les macros suivent).
  const etapes = etapesAvecCalculee(cibles);
  const i = etapes.findIndex((e) => e.nom === "Cible du jour") + 1;
  const lignes = i > 0 ? [...etapes.slice(0, i), ...reste.etapes.slice(1), ...etapes.slice(i)] : reste.etapes;
  const mention = mentionCible(cibles);
  const macros = [
    { nom: "Protéines", grammes: m.proteines, cible: cibles.proteinesG, minimum: false },
    { nom: "Glucides", grammes: m.glucides, cible: cibles.glucidesG, minimum: partiel },
    { nom: "Lipides", grammes: m.lipides, cible: cibles.lipidesG, minimum: partiel },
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
          {mention ? (
            <p className="mention-cible">
              Cible {mention} · {lectureCalculee(cibles)}
            </p>
          ) : null}
          <LienCible manuelle={mention !== null} />
          <dl className="jour__macros">
            {macros.map((x, k) => (
              <div key={x.nom} className={`jour__macro jour__macro--${k + 1}`}>
                <dt><span className="jour__repere" aria-hidden />{x.nom}</dt>
                <dd className="chiffre">{lectureMacro(x.grammes, x.minimum)} <span className="unite">/ {x.cible} g</span></dd>
              </div>
            ))}
          </dl>
          {partiel ? <p className="champ__aide">{MENTION_MACROS_PARTIELLES}</p> : null}
        </div>
      }
      lignes={lignes}
      source={`${sourcesCibles(cibles.depenseMesuree)} Journal : Ciqual 2025 (Anses), Open Food Facts.`}
    />
  );
}
