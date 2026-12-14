// Journal alimentaire (lib/foods). Valeurs nutritionnelles pour 100 g.
export const JOURNAL = {
  RECHERCHE_MIN_CARACTERES: 2,
  RECHERCHE_RESULTATS_MAX: 30,
  RECHERCHE_DELAI_MS: 250,
  RECENTS_MAX: 12,
  RECENTS_LIGNES_LUES: 200,
  FAVORIS_MAX: 60,
  QUANTITE_DEFAUT_G: 100,
  QUANTITES_RAPIDES_G: [50, 100, 150, 200],
  QUANTITE_PAS_G: 10,
  QUANTITE_MAX_G: 3000,
  // 100 g de lipides purs = 900 kcal : rien ne peut dépasser.
  KCAL_100G_MAX: 900,
  MACRO_100G_MAX: 100,
  NOM_MAX: 120,
  // Saisie et navigation : jusqu'à un mois en arrière, jamais demain.
  JOURS_PASSES_MAX: 30,
  // Fin de chaque repas en minutes depuis minuit (heure locale) : le repas proposé par défaut.
  FIN_REPAS_MIN: { matin: 630, midi: 900, collation: 1080 },
  // Boost de classement : tes aliments avant ceux des bases publiques.
  BONUS_PERSO: 2,
} as const;

// Open Food Facts : appelé par le serveur seulement, jamais à la frappe (10 recherches par minute et par IP).
export const OPEN_FOOD_FACTS = {
  URL_RECHERCHE: "https://search.openfoodfacts.org/search",
  USER_AGENT: "HalterEgo/0.4 (+https://halterego.vercel.app)",
  RESULTATS: 20,
  DELAI_MS: 6000,
  CACHE_JOURS: 7,
  KJ_PAR_KCAL: 4.184,
  TROP_DE_REQUETES: 429,
} as const;

// Repas libre (ADR-0005 § 4) : une ligne libre vaut 100 g d'elle-même, kcal et protéines = valeurs du repas.
export const REPAS_LIBRE = {
  QUANTITE_CONVENTION_G: 100,
  // Valeur de l'énum source_aliment, et référence d'aliment d'une ligne libre (deux rôles, même mot).
  SOURCE: "libre",
  REF: "libre",
  // Bornes de saisie d'un repas : un repas, pas une journée (la journée la plus lourde de CIBLE_MANUELLE reste hors de portée).
  KCAL_MAX: 5000,
  PROTEINES_MAX_G: 500,
} as const;

// Stock d'aliments (ADR-0005 § 5) : catégories et défaut du carnet (calculs-nutrition.js:93-94).
export const STOCK = {
  CATEGORIES: ["Protéines", "Féculents", "Fruits & légumes", "Produits laitiers", "Épicerie", "Snacks & boissons"],
  CATEGORIE_DEFAUT: "Épicerie",
  NOM_MAX: 120,
  // Les valeurs d'un produit du stock sont données pour 100 g, ou par unité quand il en a une.
  BASE_G: 100,
  UNITE_MASSE: "g",
  DECIMALES_PROTEINES: 1,
  // Bornes de saisie : valeurs par unité possibles (une pizza entière), donc au-delà des 900 kcal pour 100 g.
  KCAL_MAX: 5000,
  PROTEINES_MAX_G: 500,
  QUANTITE_TEXTE_MAX: 60,
  UNITE_MAX: 30,
} as const;

// Écran du stock : quantité proposée à « En faire un repas » (la base de 100 g, ou une unité), durée de « Annuler » d'un retrait.
export const STOCK_ECRAN = {
  QUANTITE_UNITE_DEFAUT: 1,
  ANNULER_MS: 8000,
} as const;
