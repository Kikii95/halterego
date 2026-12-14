import { defaultDb, type DB } from "./base";

// Une transaction pour un service qui écrit dans plusieurs tables : tout ou rien. Le handle rendu s'utilise comme `DB`.
export async function dansUneTransaction<T>(travail: (tx: DB) => Promise<T>, database: DB = defaultDb): Promise<T> {
  return database.transaction(async (tx) => travail(tx as unknown as DB));
}

export const transactionRepository = { dansUneTransaction };
