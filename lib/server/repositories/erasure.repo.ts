import { eq } from "drizzle-orm";
import { db as defaultDb, type DB } from "@/db/client";
import { profil, programmeActif, pushSubscription, seance, serie, userAccount } from "@/db/schema";

// Efface les donnees de l'utilisateur mais conserve le compte, les passkeys et les consentements.
// Chaque nouvelle table de donnees (pesees, repas, seances...) DOIT etre ajoutee ici.
export async function deleteAllData(accountId: string, database: DB = defaultDb): Promise<void> {
  await database.transaction(async (tx) => {
    await tx.delete(pushSubscription).where(eq(pushSubscription.accountId, accountId));
    await tx.delete(profil).where(eq(profil.accountId, accountId));
    await tx.delete(serie).where(eq(serie.accountId, accountId));
    await tx.delete(seance).where(eq(seance.accountId, accountId));
    await tx.delete(programmeActif).where(eq(programmeActif.accountId, accountId));
  });
}

// Supprime le compte : les FK onDelete cascade effacent toutes les donnees liees.
export async function deleteAccount(accountId: string, database: DB = defaultDb): Promise<void> {
  await database.delete(userAccount).where(eq(userAccount.id, accountId));
}

export const erasureRepository = { deleteAllData, deleteAccount };
