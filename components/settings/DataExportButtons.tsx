"use client";

import { Picto } from "@/components/signature/Picto";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function DataExportButtons() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Exporter mes donnees</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Télécharge toutes tes données (droit à la portabilité, RGPD art. 20).
        </p>
        <div className="flex gap-3">
          <Button asChild variant="outline" className="min-h-touch flex-1">
            <a href="/api/export/csv" download>
              <Picto nom="telecharger" className="size-4" aria-hidden /> CSV
            </a>
          </Button>
          <Button asChild variant="outline" className="min-h-touch flex-1">
            <a href="/api/export/json" download>
              <Picto nom="telecharger" className="size-4" aria-hidden /> JSON
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
