import type { PaquetSeance } from "@/lib/validation/seance";

// Les appels du navigateur vers les routes de séance qui ne passent pas par la file hors ligne : la suppression d'une séance
// entière et son annulation. Ces gestes demandent le réseau ; sans lui, ils échouent à l'écran (jamais en silence).

type Reponse<T> = { ok: true; resultat: T } | { ok: false; erreur: string };

const HORS_LIGNE = "Pas de réseau : rien n'a été modifié.";

async function poster<T>(endpoint: string, corps: unknown): Promise<Reponse<T>> {
  try {
    const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const json = (await res.json()) as { ok?: boolean; resultat?: T; error?: string };
    return res.ok && json.ok ? { ok: true, resultat: json.resultat as T } : { ok: false, erreur: json.error ?? "Échec de l'opération" };
  } catch {
    return { ok: false, erreur: HORS_LIGNE };
  }
}

// Rend le paquet (séance et séries) que `restaurerSeance` réécrit pour annuler.
export const supprimerSeance = (seanceId: string) => poster<PaquetSeance>("/api/seance/supprimer", { seanceId });

export const restaurerSeance = (paquet: PaquetSeance) => poster<{ recree: boolean }>("/api/seance/restaurer", paquet);
