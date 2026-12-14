export class CorpsTropGros extends Error {}

// Lit le corps en texte sans dépasser `octetsMax` : refus d'après content-length, puis arrêt de la lecture dès que la borne est franchie.
export async function lireCorpsBorne(req: Request, octetsMax: number): Promise<string> {
  const annonce = Number(req.headers.get("content-length"));
  if (Number.isFinite(annonce) && annonce > octetsMax) throw new CorpsTropGros();
  if (!req.body) return "";
  const lecteur = req.body.getReader();
  const decodeur = new TextDecoder();
  let texte = "";
  let recus = 0;
  for (let lot = await lecteur.read(); !lot.done; lot = await lecteur.read()) {
    recus += lot.value.byteLength;
    if (recus > octetsMax) {
      await lecteur.cancel();
      throw new CorpsTropGros();
    }
    texte += decodeur.decode(lot.value, { stream: true });
  }
  return texte + decodeur.decode();
}
