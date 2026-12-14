import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionsFiche } from "@/components/propositions/ActionsFiche";
import { FicheSeance } from "@/components/propositions/FicheSeance";
import { PageHeader } from "@/components/shared/PageHeader";
import { Picto } from "@/components/signature/Picto";
import { PROPOSITIONS_ECRAN } from "@/core/constants";
import { isAppError } from "@/core/errors";
import { idDepuisAdresse, sousTitre } from "@/lib/propositions/ecran";
import { requireAccountId } from "@/lib/server/current-user";
import { detailProposition, type DetailProposition } from "@/lib/server/services/propositions.service";

export const metadata: Metadata = { title: "Séance à proposer" };

async function lireDetail(accountId: string, brut: string): Promise<DetailProposition> {
  const id = idDepuisAdresse(brut);
  if (!id) notFound();
  try {
    return await detailProposition(accountId, id);
  } catch (erreur) {
    if (isAppError(erreur) && erreur.code === "not_found") notFound();
    throw erreur;
  }
}

// La fiche d'une séance à proposer : lecture, puis « Copier le texte ». Introuvable : 404.
export default async function FicheSeancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const accountId = await requireAccountId();
  const { fiche, texte } = await lireDetail(accountId, id);
  return (
    <div className="grid gap-6 cascade">
      <Link href={PROPOSITIONS_ECRAN.ROUTE_LISTE} className="fiche__retour">
        <Picto nom="chevron" className="fiche__retour-picto" /> Séances à proposer
      </Link>
      <PageHeader title={fiche.titre} description={sousTitre(fiche) || undefined} action={<ActionsFiche id={fiche.id} texte={texte} />} />
      <FicheSeance fiche={fiche} />
    </div>
  );
}
