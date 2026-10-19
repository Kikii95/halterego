"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="max-w-xs space-y-4 text-center">
        <AlertTriangle className="mx-auto size-9 text-destructive" aria-hidden />
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">Une erreur est survenue</h1>
          <p className="text-sm text-muted-foreground">
            Impossible de charger cette page. Réessaie dans un instant.
          </p>
        </div>
        <Button onClick={reset} className="min-h-touch">
          Réessayer
        </Button>
      </div>
    </div>
  );
}
