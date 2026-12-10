// « Télécharger en PDF » : la fiche rendue dans un gabarit hors écran large comme un téléphone, capturée par html2canvas,
// posée dans un PDF jsPDF d'une seule page haute (coupée entre deux blocs au-delà de 14 000 points), liens « Voir le
// geste » cliquables, enregistrée par la capacité `downloads`. Les deux bibliothèques se chargent au premier clic.
const BIBLIOTHEQUES_PDF = [
  ["https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js", "sha512-BNaRQnYJYiPSqHHDb58B0yaPfCu+Wgds8Gp/gU33kqBtgNS4tSPHuGibyoeqMV/TJlSKda6FXzoEyYGjTe+vXA=="],
  ["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js", "sha512-qZvrmS2ekKPF2mSznTQsxqPgnpkI4DNTlrdUmTzrDgektczlKNRRhy5X5AAOnx5S09ydFYWWNSfcEqDTTHgtNA=="],
];
const ECHELLE_PDF = 2;
const HAUTEUR_MAX_PAGE = 14000;
const CODES_SANS_RECOURS = ["unavailable", "host_unavailable"];
const SCRIPTS_CHARGES = new Map();

function chargerScript([url, empreinte]) {
  if (!SCRIPTS_CHARGES.has(url)) {
    SCRIPTS_CHARGES.set(url, new Promise((ok, ko) => {
      const s = document.createElement("script");
      Object.assign(s, { src: url, async: true, integrity: empreinte, crossOrigin: "anonymous", referrerPolicy: "no-referrer" });
      s.onload = ok;
      s.onerror = () => { SCRIPTS_CHARGES.delete(url); s.remove(); ko(new Error("bibliothèque")); };
      document.head.append(s);
    }));
  }
  return SCRIPTS_CHARGES.get(url);
}

/** Pages de hauteur ≤ 14 000 points, coupées au dernier début de bloc qui tient ; une seule page le plus souvent. */
function decouper(hauteur, bords) {
  const pages = [];
  let debut = 0;
  while (hauteur - debut > HAUTEUR_MAX_PAGE) {
    const tiennent = bords.filter(y => y > debut && y - debut <= HAUTEUR_MAX_PAGE);
    const fin = tiennent.length ? Math.max(...tiennent) : debut + HAUTEUR_MAX_PAGE;
    pages.push([debut, fin]);
    debut = fin;
  }
  pages.push([debut, hauteur]);
  return pages;
}

function mesurerGabarit(g) {
  const r = g.getBoundingClientRect(), rel = n => { const b = n.getBoundingClientRect(); return { x: b.left - r.left, y: b.top - r.top, l: b.width, h: b.height }; };
  return {
    largeur: Math.ceil(r.width), hauteur: Math.ceil(r.height),
    liens: [...g.querySelectorAll("a[data-lien-pdf]")].filter(a => a.href.startsWith("https://")).map(a => ({ url: a.href, ...rel(a) })),
    bords: [...g.querySelectorAll("[data-coupe]")].map(n => rel(n).y),
  };
}

function poserPages(canvas, m) {
  const { jsPDF } = window.jspdf, pages = decouper(m.hauteur, m.bords), ratio = canvas.width / m.largeur;
  let doc = null;
  for (const [debut, fin] of pages) {
    const haut = fin - debut, morceau = document.createElement("canvas");
    morceau.width = canvas.width;
    morceau.height = Math.round(haut * ratio);
    morceau.getContext("2d").drawImage(canvas, 0, Math.round(debut * ratio), canvas.width, morceau.height, 0, 0, canvas.width, morceau.height);
    const format = [m.largeur, haut], sens = haut >= m.largeur ? "p" : "l";
    if (doc) doc.addPage(format, sens); else doc = new jsPDF({ orientation: sens, unit: "pt", format, compress: true });
    doc.addImage(morceau, "PNG", 0, 0, m.largeur, haut);
    for (const l of m.liens.filter(x => x.y >= debut && x.y < fin)) doc.link(l.x, l.y - debut, l.l, l.h, { url: l.url });
  }
  return sansProducteur(new Uint8Array(doc.output("arraybuffer")));
}

/** Le PDF ne nomme aucun outil : la mention du producteur est effacée à longueur égale (la table des renvois reste juste). */
function sansProducteur(octets) {
  const cle = Array.from("/Producer (", c => c.charCodeAt(0)), fin = ")".charCodeAt(0), espace = " ".charCodeAt(0);
  for (let i = 0; i + cle.length < octets.length; i++) {
    if (!cle.every((c, k) => octets[i + k] === c)) continue;
    for (let k = i + cle.length; k < octets.length && octets[k] !== fin; k++) octets[k] = espace;
    break;
  }
  return new Blob([octets], { type: "application/pdf" });
}

async function fabriquerPdf(s) {
  await Promise.all(BIBLIOTHEQUES_PDF.map(chargerScript));
  await document.fonts.ready;
  const g = el("div", "export-pdf");
  g.setAttribute("aria-hidden", "true");
  g.append(ficheSeance(s, { export: true }));
  document.body.append(g);
  try {
    const m = mesurerGabarit(g), fond = getComputedStyle(g).backgroundColor;
    const canvas = await window.html2canvas(g, { scale: ECHELLE_PDF, backgroundColor: fond, useCORS: true, logging: false, width: m.largeur, height: m.hauteur, windowWidth: m.largeur });
    return poserPages(canvas, m);
  } finally {
    g.remove();
  }
}

const nomPdf = s => `${slug(s.id || s.titre) || "seance"}.pdf`;

/** Refus lus sur `erreur.code` ; jamais de nouvel essai automatique. */
function refusTelechargement(e) {
  const code = e && e.code;
  if (code === "declined") return null;
  if (code === "rate_limited") return { texte: "Réessaie dans un instant." };
  if (CODES_SANS_RECOURS.includes(code)) UIP.downloads = null;
  return { texte: "Téléchargement impossible ici." };
}

async function telechargerPdf(s) {
  if (UIP.pdf) return;
  UIP.pdf = s.id || s.titre;
  UIP.statut = null;
  rendreReperes();
  try {
    const downloads = await window.claude.use("downloads");
    if (!downloads) { UIP.downloads = null; UIP.statut = { texte: "Téléchargement impossible ici." }; return; }
    let blob;
    try { blob = await fabriquerPdf(s); } catch { UIP.statut = { texte: "PDF impossible à fabriquer : la mise en page demande une connexion. Réessaie une fois en ligne." }; return; }
    await downloads.save({ filename: nomPdf(s), data: blob });
    UIP.statut = { ok: true, texte: "PDF enregistré." };
  } catch (e) {
    UIP.statut = refusTelechargement(e);
  } finally {
    UIP.pdf = null;
    rendreReperes();
    ($("seances-pdf") || $("seances-copier"))?.focus({ preventScroll: true });
  }
}
