import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModifierSeance } from "@/components/seance/ModifierSeance";
import { planEnPlus, planJour } from "@/lib/training";
import type { SerieCarnet } from "@/lib/training/carnet";
import { CadreVitrine } from "../CadreVitrine";
import { HISTORIQUE_EXEMPLE } from "../donnees";
import { CATALOGUE_PARITE, JOUR_PARITE } from "../donnees-parite";

export const metadata: Metadata = { title: "Vitrine · rattraper une séance", robots: { index: false, follow: false } };

const DEBUT_A = "2026-12-10T17:30:00.000Z";
const FAITE_A = "2026-12-10T18:00:00.000Z";

// Le rattrapage d'une séance passée sur un exemple : l'échauffement à cocher, un squat auquel manque une série,
// un superset complet, un gainage sans série, et un rowing ajouté hors programme (deux séries en plus).
// Les gestes appellent le vrai serveur : sans session, l'écran affiche l'erreur et ne change rien.
export default function VitrineModifierPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const prevus = planJour(JOUR_PARITE, HISTORIQUE_EXEMPLE, { catalogue: CATALOGUE_PARITE });
  const rowing = CATALOGUE_PARITE.get("rowing-barre");
  if (!rowing) notFound();
  const exercices = [...prevus, planEnPlus(rowing, prevus.length)];
  const serie = (position: number, numero: number, chargeKg: number, reps: number): SerieCarnet => ({
    id: `exemple-${position}-${numero}`,
    exerciceId: exercices[position]?.exerciceId ?? "",
    position,
    numero,
    chargeKg,
    reps,
    faiteA: FAITE_A,
  });
  const series = [
    serie(1, 1, 100, 8), serie(1, 2, 100, 7), serie(1, 3, 100, 6),
    serie(2, 1, 16, 12), serie(2, 2, 16, 11), serie(2, 3, 16, 10),
    serie(3, 1, 14, 12), serie(3, 2, 14, 12), serie(3, 3, 14, 11),
    serie(5, 1, 60, 10), serie(5, 2, 60, 9),
  ];
  return (
    <CadreVitrine actif="Séance">
      <div className="grid gap-4 cascade">
        <p className="libelle m-0" role="note">Rattrapage · {JOUR_PARITE.nom}</p>
        <ModifierSeance
          seanceId="exemple"
          debutA={DEBUT_A}
          plan={{ exercices, premierEnPlus: prevus.length, catalogue: [...CATALOGUE_PARITE.values()] }}
          series={series}
          notes="Épaule droite un peu gênée au développé."
          retour="/vitrine/carnet"
        />
      </div>
    </CadreVitrine>
  );
}
