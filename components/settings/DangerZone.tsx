"use client";

import { toast } from "sonner";
import { Picto } from "@/components/signature/Picto";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { clearQueue } from "@/lib/offline/queue";
import { deleteAccountAction, wipeDataAction } from "@/app/(app)/settings/privacy/actions";

export function DangerZone() {
  const wipe = async () => {
    const result = await wipeDataAction();
    await clearQueue().catch(() => {}); // les saisies en attente sont des donnees effacees
    if (result.ok) toast.success("Données effacées");
    else toast.error(result.error ?? "Échec");
  };

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-base text-destructive">Zone dangereuse</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Le droit à l'effacement (RGPD art. 17). Ces actions sont irréversibles.
        </p>
        <ConfirmDialog
          trigger={
            <Button variant="outline" className="min-h-touch w-full">
              <Picto nom="corbeille" className="size-4" aria-hidden /> Effacer mes données
            </Button>
          }
          title="Effacer toutes tes données ?"
          description="Tes pesées, repas, séances et objectifs seront définitivement supprimés. Ton compte reste actif."
          confirmLabel="Effacer"
          requireText="EFFACER"
          destructive
          onConfirm={wipe}
        />
        <ConfirmDialog
          trigger={
            <Button variant="destructive" className="min-h-touch w-full">
              <Picto nom="corbeille" className="size-4" aria-hidden /> Supprimer mon compte
            </Button>
          }
          title="Supprimer définitivement ton compte ?"
          description="Toutes tes données et ton compte seront supprimés. Tu seras déconnecté."
          confirmLabel="Supprimer"
          requireText="SUPPRIMER"
          destructive
          onConfirm={async () => {
            await clearQueue().catch(() => {}); // purge AVANT la suppression + deconnexion
            await deleteAccountAction();
          }}
        />
      </CardContent>
    </Card>
  );
}
