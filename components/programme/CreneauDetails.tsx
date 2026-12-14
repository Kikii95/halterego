import { toast } from "sonner";
import { TOAST } from "@/core/constants";
import { ChampChoix, ChampLong, ChampTexte, type OptionChoix } from "./Champs";
import { etiquettesFourchette } from "./libelles";
import { varianteNeuve, type CreneauForme, type VarianteForme } from "./editeur-forme";

// Les réglages moins courants d'un créneau, repliés : charge de départ, zone, consigne, lien du geste, et la variante
// « poste pris » (l'exercice qui remplace celui-ci quand la machine est occupée).

interface CreneauDetailsProps {
  id: string;
  creneau: CreneauForme;
  options: readonly OptionChoix[];
  secondes: boolean;
  onChange: (patch: Partial<CreneauForme>) => void;
}

function Variante({ id, variante, options, secondes, onChange }: { id: string; variante: VarianteForme; options: readonly OptionChoix[]; secondes: boolean; onChange: (v: VarianteForme) => void }) {
  const maj = (patch: Partial<VarianteForme>) => onChange({ ...variante, ...patch });
  const bornes = etiquettesFourchette(secondes);
  return (
    <div className="creneau__variante">
      <ChampChoix id={`${id}-v-exo`} label="Exercice de remplacement" value={variante.exerciceId} onChange={(exerciceId) => maj({ exerciceId })} options={options} vide="Choisir un exercice" required />
      <div className="creneau__nombres">
        <ChampTexte id={`${id}-v-min`} label={bornes.min} value={variante.repsMin} onChange={(repsMin) => maj({ repsMin })} saisie={{ nombre: true }} />
        <ChampTexte id={`${id}-v-max`} label={bornes.max} value={variante.repsMax} onChange={(repsMax) => maj({ repsMax })} saisie={{ nombre: true }} />
        <ChampTexte id={`${id}-v-charge`} label="Charge" value={variante.chargeDepartKg} onChange={(chargeDepartKg) => maj({ chargeDepartKg })} saisie={{ unite: "kg", nombre: true }} />
      </div>
      <ChampLong id={`${id}-v-consigne`} label="Consigne de la variante" value={variante.consigne} onChange={(consigne) => maj({ consigne })} />
      <ChampTexte id={`${id}-v-geste`} label="Lien du geste de la variante" value={variante.geste} onChange={(geste) => maj({ geste })} />
    </div>
  );
}

export function CreneauDetails({ id, creneau, options, secondes, onChange }: CreneauDetailsProps) {
  const maj = onChange;
  const variante = creneau.variante;
  const retirerVariante = () => {
    maj({ variante: null });
    toast("Variante retirée", { duration: TOAST.ANNULER_MS, action: { label: "Annuler", onClick: () => maj({ variante }) } });
  };
  return (
    <details className="creneau__plus">
      <summary>Plus de réglages</summary>
      <div className="creneau__reglages">
        <div className="creneau__nombres">
          <ChampTexte id={`${id}-charge`} label="Charge de départ" value={creneau.chargeDepartKg} onChange={(chargeDepartKg) => maj({ chargeDepartKg })} saisie={{ unite: "kg", nombre: true }} />
          <ChampTexte id={`${id}-zone`} label="Zone" value={creneau.zone} onChange={(zone) => maj({ zone })} saisie={{ aide: "Cage à squat, poulies…" }} />
        </div>
        <ChampTexte id={`${id}-sous`} label="Sous-titre" value={creneau.sousTitre} onChange={(sousTitre) => maj({ sousTitre })} />
        <ChampLong id={`${id}-consigne`} label="Consigne" value={creneau.consigne} onChange={(consigne) => maj({ consigne })} />
        <ChampTexte id={`${id}-geste`} label="Lien du geste" value={creneau.geste} onChange={(geste) => maj({ geste })} saisie={{ aide: "Une adresse, ou des mots pour une recherche vidéo." }} />
        {variante ? (
          <>
            <Variante id={id} variante={variante} options={options} secondes={secondes} onChange={(v) => maj({ variante: v })} />
            <button type="button" className="creneau__lien" onClick={retirerVariante}>Retirer la variante</button>
          </>
        ) : (
          <button type="button" className="creneau__lien" onClick={() => maj({ variante: varianteNeuve("", creneau) })}>Ajouter une variante « poste pris »</button>
        )}
      </div>
    </details>
  );
}
