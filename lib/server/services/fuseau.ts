import { APP } from "@/core/constants";
import { accountRepository } from "../repositories/account.repo";

// Le fuseau du compte, qui fixe « aujourd'hui » pour le journal et les cibles. Sans dépendance à la session.
export async function fuseauDuCompte(accountId: string): Promise<string> {
  const account = await accountRepository.findById(accountId);
  return account?.timezone ?? APP.DEFAULT_TIMEZONE;
}
