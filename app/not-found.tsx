import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="relative grid min-h-[80vh] place-items-center overflow-hidden px-4">
      <div className="sunrise-glow pointer-events-none absolute inset-x-0 top-0 h-64" aria-hidden />
      <div className="relative max-w-xs space-y-4 text-center">
        <SearchX className="mx-auto size-10 text-primary" aria-hidden />
        <div className="space-y-1">
          <p className="text-3xl font-bold">404</p>
          <h1 className="text-lg font-semibold">Page introuvable</h1>
          <p className="text-sm text-muted-foreground">
            Cette page n&apos;existe pas ou a été déplacée.
          </p>
        </div>
        <Button asChild className="min-h-touch">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </div>
  );
}
