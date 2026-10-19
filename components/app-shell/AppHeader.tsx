import Link from "next/link";
import { APP } from "@/core/constants";
import { Embleme } from "@/components/signature/Embleme";

export function AppHeader() {
  return (
    <header className="entete-app pt-safe">
      <Link href="/" className="flex min-h-touch items-center gap-2.5">
        <Embleme className="size-8" />
        <span className="font-heading text-2xl font-extrabold uppercase">{APP.NAME}</span>
      </Link>
    </header>
  );
}
