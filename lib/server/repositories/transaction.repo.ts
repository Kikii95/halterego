import { defaultDb, type DB } from "./base";

// Une transaction pour un service qui écrit dans plusieurs tables : tout ou rien. Le handle rendu s'utilise comme `DB`.
export async function dansUneTransaction<T>(travail: (tx: DB) => Promise<T>, database: DB = defaultDb): Promise<T> {
  // Drizzle type la transaction à part de la base (PgTransaction n'a pas `$client`) ; les deux offrent la même API de requête, que seuls les dépôts utilisent.
  return database.transaction(async (tx) => travail(tx as unknown as DB));
}

export const transactionRepository = { dansUneTransaction };
