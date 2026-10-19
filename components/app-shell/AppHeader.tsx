import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { APP } from "@/core/constants";
import { ThemeToggle } from "./ThemeToggle";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md pt-safe">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/" className="flex min-h-touch items-center gap-2.5">
          <Dumbbell className="size-5 text-primary" aria-hidden />
          <span className="font-heading text-xl font-bold">{APP.NAME}</span>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
