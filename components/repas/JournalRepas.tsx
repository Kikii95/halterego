"use client";

import { Picto } from "@/components/signature/Picto";
import { REPAS, parRepas, type Aliment, type Repas } from "@/lib/foods";
import { nombre } from "@/lib/nutrition";
import type { Journee } from "@/lib/server/services/journal.service";
import { AjoutAliment } from "./AjoutAliment";
import { AjoutLibre } from "./AjoutLibre";
import { BlocRepas } from "./BlocRepas";
import { Recherche } from "./Recherche";
import { MENTION_SOURCES } from "./sources";
import { TotauxJour } from "./TotauxJour";
import { useJournal } from "./useJournal";

// L'écran Repas : à gauche (en haut sur mobile) trouver et doser, à droite la journée par repas et ses totaux.
// Le repas qui reçoit l'ajout est celui de l'heure, ou celui qu'on touche.

function CopierLaJournee({ journee, onCopier }: { journee: Journee; onCopier: () => void }) {
  const nb = REPAS.reduce((n, r) => n + journee.hier[r].nb, 0);
  if (journee.lignes.length > 0 || nb === 0) return null;
  const kcal = REPAS.reduce((n, r) => n + journee.hier[r].kcal, 0);
  return (
    <button type="button" className="comme-hier comme-hier--journee" onClick={onCopier}>
      <Picto nom="recopier" className="size-5" />
      <span>Recopier toute la journée d&apos;hier</span>
      <span className="chiffre comme-hier__detail">
        {nb} aliments · {nombre(kcal)} kcal
      </span>
    </button>
  );
}

export function JournalRepas({ journee, alimentInitial = null }: { journee: Journee; alimentInitial?: Aliment | null }) {
  const j = useJournal(journee, alimentInitial);
  const groupes = parRepas(journee.lignes);
  const estFavori = (cle: string) => journee.favoris.some((f) => `${f.source}:${f.ref}` === cle);
  return (
    <div className={j.selection || j.libre ? "repas-ecran repas-ecran--dosage" : "repas-ecran"} aria-busy={j.enCours}>
      <div className="repas-ecran__saisie">
        {j.libre ? (
          <AjoutLibre repas={j.repas} onEnregistrer={j.ajouterLibre} onAnnuler={j.fermerLibre} />
        ) : j.selection ? (
          <AjoutAliment
            selection={j.selection}
            repas={j.repas}
            favori={estFavori(`${j.selection.aliment.source}:${j.selection.aliment.ref}`)}
            onQuantite={j.setQuantite}
            onAjouter={j.ajouter}
            onAnnuler={j.annuler}
            onFavori={() => j.selection && j.basculerFavori(j.selection.aliment)}
          />
        ) : (
          <Recherche recents={journee.recents} favoris={journee.favoris} onChoisir={j.choisir} onLibre={j.ouvrirLibre} />
        )}
      </div>
      <div className="repas-ecran__jour">
        <TotauxJour total={journee.total} cibles={journee.cibles} partiel={journee.macrosPartielles} action={<a href="#journee" className="calcul__bouton totaux__aller">Les repas</a>} />
        <CopierLaJournee journee={journee} onCopier={() => j.copierHier(null)} />
        <div id="journee" className="surface journee" data-lueur>
          {REPAS.map((r: Repas) => (
            <BlocRepas
              key={r}
              repas={r}
              lignes={groupes[r]}
              hier={journee.hier[r]}
              actif={r === j.repas}
              gestes={{
                onActiver: () => j.setRepas(r),
                onCopierHier: () => j.copierHier(r),
                onModifier: j.modifier,
                onModifierLibre: j.modifierLibre,
                onSupprimer: j.supprimer,
              }}
            />
          ))}
        </div>
        <p className="calcul__source">{MENTION_SOURCES}</p>
      </div>
    </div>
  );
}
