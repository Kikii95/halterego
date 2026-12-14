import { Picto } from "@/components/signature/Picto";
import { Button } from "@/components/ui/button";
import { PROGRAMME_PERSO } from "@/core/constants";
import type { Exercice } from "@/lib/training";
import { ChampTexte, type OptionChoix } from "./Champs";
import { CreneauEditeur } from "./CreneauEditeur";
import type { CreneauForme, JourForme } from "./editeur-forme";

// Une journée du programme : son nom, ses exercices dans l'ordre, de quoi en ajouter. Monter et descendre au bouton, sans glisser-déposer.

interface JourEditeurProps {
  index: number;
  total: number;
  jour: JourForme;
  exercices: readonly Exercice[];
  options: readonly OptionChoix[];
  onNom: (nom: string) => void;
  onDeplacer: (sens: -1 | 1) => void;
  onRetirer: () => void;
  onAjouterCreneau: () => void;
  onCreneau: (creneauCle: string, patch: Partial<CreneauForme>) => void;
  onDeplacerCreneau: (index: number, sens: -1 | 1) => void;
  onRetirerCreneau: (index: number) => void;
}

export function JourEditeur(p: JourEditeurProps) {
  const { index, total, jour } = p;
  const id = `jour-${jour.cle}`;
  return (
    <section className="surface jour-editeur" data-lueur aria-labelledby={`${id}-titre`}>
      <div className="creneau__tete">
        <h2 id={`${id}-titre`} className="libelle m-0">Journée {index + 1}</h2>
        <div className="gestes">
          <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => p.onDeplacer(-1)} aria-label={`Monter la journée ${index + 1}`}><Picto nom="haut" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={index === total - 1} onClick={() => p.onDeplacer(1)} aria-label={`Descendre la journée ${index + 1}`}><Picto nom="bas" /></Button>
          <Button type="button" variant="ghost" size="icon" disabled={total === 1} onClick={p.onRetirer} aria-label={`Retirer la journée ${index + 1}`}><Picto nom="corbeille" /></Button>
        </div>
      </div>
      <ChampTexte id={`${id}-nom`} label="Nom de la journée" value={jour.nom} onChange={p.onNom} saisie={{ aide: "Haut du corps, Jambes, Séance A…", required: true, maxLength: PROGRAMME_PERSO.NOM_MAX }} />
      {jour.creneaux.length === 0 ? (
        <p className="champ__aide">Cette journée n&apos;a pas encore d&apos;exercice.</p>
      ) : (
        <ol className="creneaux">
          {jour.creneaux.map((c, i) => (
            <CreneauEditeur
              key={c.cle}
              id={`${id}-${c.cle}`}
              index={i}
              creneaux={jour.creneaux}
              exercices={p.exercices}
              options={p.options}
              gestes={{
                onChange: (patch) => p.onCreneau(c.cle, patch),
                onDeplacer: (sens) => p.onDeplacerCreneau(i, sens),
                onRetirer: () => p.onRetirerCreneau(i),
              }}
            />
          ))}
        </ol>
      )}
      <Button type="button" variant="outline" size="lg" onClick={p.onAjouterCreneau}><Picto nom="plus" />Ajouter un exercice</Button>
    </section>
  );
}
