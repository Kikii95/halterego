// Âge en années révolues à une date donnée (dates ISO AAAA-MM-JJ, sans fuseau).

function parties(iso: string): [number, number, number] {
  const [an = 0, mois = 0, jour = 0] = iso.split("-").map(Number);
  return [an, mois, jour];
}

export function ageAu(naissance: string, ceJour: string): number {
  const [an, mois, jour] = parties(naissance);
  const [an2, mois2, jour2] = parties(ceJour);
  const anniversairePasse = mois2 > mois || (mois2 === mois && jour2 >= jour);
  return an2 - an - (anniversairePasse ? 0 : 1);
}
