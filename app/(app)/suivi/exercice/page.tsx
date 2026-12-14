import type { Metadata } from "next";
import { VueProgression } from "@/components/suivi/VueProgression";
import { requireAccountId } from "@/lib/server/current-user";
import { progressionExercice, suiviEntrainement } from "@/lib/server/services/suivi.service";

export const metadata: Metadata = { title: "Progression d'un exercice" };

// La progression d'un exercice parmi ceux déjà notés ; un exercice inconnu redonne le plus récent.
export default async function ProgressionPage({ searchParams }: { searchParams: Promise<{ exercice?: string; tout?: string }> }) {
  const accountId = await requireAccountId();
  const { exercice, tout } = await searchParams;
  const { exercices } = await suiviEntrainement(accountId, { semaines: 1 });
  const choisi = exercices.find((e) => e.id === exercice) ?? exercices[0];
  const vue = choisi ? await progressionExercice(accountId, choisi.id) : null;
  return <VueProgression exercices={exercices} vue={vue} toutVoir={tout === "1"} />;
}
