import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { VueImprimer } from "@/components/propositions/VueImprimer";
import { isAppError } from "@/core/errors";
import { idDepuisAdresse } from "@/lib/propositions/ecran";
import { titreDocument } from "@/lib/propositions/imprimable";
import { requireAccountId } from "@/lib/server/current-user";
import { detailProposition } from "@/lib/server/services/propositions.service";

const lireFiche = cache(async (brut: string) => {
  const id = idDepuisAdresse(brut);
  if (!id) notFound();
  try {
    return (await detailProposition(await requireAccountId(), id)).fiche;
  } catch (erreur) {
    if (isAppError(erreur) && erreur.code === "not_found") notFound();
    throw erreur;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: titreDocument(await lireFiche((await params).id)) };
}

// La feuille A4 d'une séance à proposer, à imprimer ou à enregistrer en PDF. Introuvable : 404.
export default async function ImprimerSeancePage({ params }: { params: Promise<{ id: string }> }) {
  return <VueImprimer fiche={await lireFiche((await params).id)} />;
}
