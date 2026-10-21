import { eq } from "drizzle-orm";
import { db as defaultDb, type DB } from "@/db/client";
import {
  alimentPerso,
  bilan,
  favori,
  ligneRepas,
  pesee,
  profil,
  programmeActif,
  pushSubscription,
  rechercheOff,
  seance,
  serie,
  userAccount,
} from "@/db/schema";

// Efface les donnees de l'utilisateur mais conserve le compte, les passkeys et les consentements.
// Chaque nouvelle table de donnees (pesees, repas, seances...) DOIT etre ajoutee ici.
export async function deleteAllData(accountId: string, database: DB = defaultDb): Promise<void> {
  await database.transaction(async (tx) => {
    await tx.delete(pushSubscription).where(eq(pushSubscription.accountId, accountId));
    await tx.delete(profil).where(eq(profil.accountId, accountId));
    await tx.delete(serie).where(eq(serie.accountId, accountId));
    await tx.delete(seance).where(eq(seance.accountId, accountId));
    await tx.delete(programmeActif).where(eq(programmeActif.accountId, accountId));
    await tx.delete(ligneRepas).where(eq(ligneRepas.accountId, accountId));
    await tx.delete(favori).where(eq(favori.accountId, accountId));
    await tx.delete(alimentPerso).where(eq(alimentPerso.accountId, accountId));
    await tx.delete(pesee).where(eq(pesee.accountId, accountId));
    await tx.delete(bilan).where(eq(bilan.accountId, accountId));
    // Les recherches Open Food Facts disent ce que tu manges : application mono-compte, le cache part avec tes données.
    await tx.delete(rechercheOff);
  });
}

// Supprime le compte : les FK onDelete cascade effacent toutes les donnees liees.
export async function deleteAccount(accountId: string, database: DB = defaultDb): Promise<void> {
  await database.transaction(async (tx) => {
    await tx.delete(userAccount).where(eq(userAccount.id, accountId));
    await tx.delete(rechercheOff);
  });
}

export const erasureRepository = { deleteAllData, deleteAccount };
