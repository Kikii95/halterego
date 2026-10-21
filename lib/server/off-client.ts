import { OPEN_FOOD_FACTS } from "@/core/constants";
import { AppError } from "@/core/errors";
import { logger } from "@/core/logger";

// Client Open Food Facts, côté serveur uniquement : User-Agent identifié, délai court, jamais à la frappe.
// Les données (ODbL) sont mises en cache par le service ; ici on ne fait que l'appel.

export async function chercherProduitsOff(requete: string): Promise<unknown[]> {
  const url = new URL(OPEN_FOOD_FACTS.URL_RECHERCHE);
  url.searchParams.set("q", requete);
  url.searchParams.set("langs", "fr");
  url.searchParams.set("page_size", String(OPEN_FOOD_FACTS.RESULTATS));
  url.searchParams.set("fields", "code,product_name,product_name_fr,brands,nutriments,serving_quantity");
  let reponse: Response;
  try {
    reponse = await fetch(url, {
      headers: { "User-Agent": OPEN_FOOD_FACTS.USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(OPEN_FOOD_FACTS.DELAI_MS),
      cache: "no-store",
    });
  } catch {
    throw new AppError("internal_error", "Open Food Facts ne répond pas, réessaie dans un moment");
  }
  if (reponse.status === OPEN_FOOD_FACTS.TROP_DE_REQUETES) {
    throw new AppError("rate_limited", "Open Food Facts limite les recherches : réessaie dans une minute");
  }
  if (!reponse.ok) {
    logger.warn("open food facts en échec", { status: reponse.status });
    throw new AppError("internal_error", "Open Food Facts ne répond pas, réessaie dans un moment");
  }
  const corps: unknown = await reponse.json().catch(() => null);
  const hits = typeof corps === "object" && corps !== null && "hits" in corps ? corps.hits : null;
  return Array.isArray(hits) ? hits : [];
}
