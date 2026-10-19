import { erasureRepository } from "../repositories/erasure.repo";

// RGPD art. 17 — droit a l'effacement.

export async function wipeUserData(accountId: string): Promise<void> {
  await erasureRepository.deleteAllData(accountId);
}

export async function deleteAccount(accountId: string): Promise<void> {
  await erasureRepository.deleteAccount(accountId);
}
