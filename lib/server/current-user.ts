import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { accountRepository } from "./repositories/account.repo";

export async function getAccountId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

// A utiliser dans les surfaces protegees : renvoie l'id ou redirige vers /login.
export async function requireAccountId(): Promise<string> {
  const id = await getAccountId();
  if (!id) redirect("/login");
  return id;
}

export async function getAccountTimezone(accountId: string): Promise<string> {
  const account = await accountRepository.findById(accountId);
  return account?.timezone ?? "Europe/Paris";
}
