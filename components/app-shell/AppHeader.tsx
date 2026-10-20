import Link from "next/link";
import { APP } from "@/core/constants";
import { Embleme } from "@/components/signature/Embleme";

export function AppHeader() {
  return (
    <header className="entete-app pt-safe">
      <Link href="/" className="flex min-h-touch items-center gap-2.5">
        <Embleme className="size-7" />
        <span className="entete-app__nom">{APP.NAME}</span>
      </Link>
    </header>
  );
}
