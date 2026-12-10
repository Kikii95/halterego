// Outils d'affichage : nœuds sans innerHTML, nombres à la française, pictos maison (trait 1,6), chiffres qui roulent.
const SVG_NS = "http://www.w3.org/2000/svg";
const DUREE_ROULEMENT_MS = 900;
const MOUVEMENT_REDUIT = matchMedia("(prefers-reduced-motion: reduce)");
const DEPART_REEL = Date.now();

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const $ = id => document.getElementById(id);
function svgEl(tag, attrs) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  return e;
}
const vider = (noeud, ...enfants) => { noeud.replaceChildren(...enfants.flat().filter(Boolean)); return noeud; };
function bouton(id, cls, texte) { const b = el("button", cls, texte); b.type = "button"; if (id) b.id = id; return b; }

/** L'heure de la page : figée par le banc au chargement, puis elle avance ; sinon l'horloge réelle. */
const maintenant = () => (typeof window.__COCKPIT_MAINTENANT__ === "number" ? window.__COCKPIT_MAINTENANT__ + Date.now() - DEPART_REEL : Date.now());

const FORMATS = new Map();
function nombre(n, dec = 0) {
  if (n == null || !Number.isFinite(+n)) return "–";
  if (!FORMATS.has(dec)) FORMATS.set(dec, new Intl.NumberFormat("fr-FR", { maximumFractionDigits: dec }));
  return FORMATS.get(dec).format(+n).replace(/ /g, " ");
}
const pluriel = (n, un, plusieurs) => `${nombre(n)} ${n > 1 ? plusieurs : un}`;
const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
const dateLongue = jour => dateMidi(jour).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dateCourte = jour => dateMidi(jour).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const initialeJour = jour => dateMidi(jour).toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
const numeroJour = jour => String(dateMidi(jour).getUTCDate());

function rouler(noeud, cible, format) {
  const depart = Number(noeud.dataset.valeur);
  noeud.dataset.valeur = String(cible);
  if (MOUVEMENT_REDUIT.matches || !Number.isFinite(depart) || depart === cible) { noeud.textContent = format(cible); return; }
  const debut = performance.now();
  const pas = t => {
    const p = Math.min(1, (t - debut) / DUREE_ROULEMENT_MS), lisse = 1 - (1 - p) ** 3;
    noeud.textContent = format(depart + (cible - depart) * lisse);
    if (p < 1 && noeud.dataset.valeur === String(cible)) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

/** Lueur qui suit le pointeur sur les surfaces [data-lueur] : une écriture par image. */
function suivrePointeur() {
  let cible = null, x = 0, y = 0, prevu = 0;
  document.addEventListener("pointermove", e => {
    cible = e.target.closest && e.target.closest("[data-lueur]");
    if (!cible) return;
    x = e.clientX; y = e.clientY;
    if (prevu) return;
    prevu = requestAnimationFrame(() => {
      prevu = 0;
      if (!cible) return;
      const r = cible.getBoundingClientRect();
      cible.style.setProperty("--px", `${x - r.left}px`);
      cible.style.setProperty("--py", `${y - r.top}px`);
    });
  }, { passive: true });
}

const PICTOS = {
  seance: ["M6.5 7v10", "M3.5 9.5v5", "M17.5 7v10", "M20.5 9.5v5", "M6.5 12h11"],
  nutrition: ["M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17", "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8"],
  suivi: ["M3.5 20h17", "M4.5 15.5l5-5 4 3 6.5-7"],
  reperes: ["M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z", "M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"],
  reglages: ["M4 7h9", "M17 7h3", "M4 17h3", "M11 17h9", "M15 5v4", "M9 15v4"],
  valider: ["M5.5 12.5l4 4L18.5 7.5"],
  externe: ["M14 4h6v6", "M20 4l-8.5 8.5", "M18 14v5.5H4.5V6H10"],
  variante: ["M6 8h12l-3.5-3.5", "M18 16H6l3.5 3.5"],
  fermer: ["M6.5 6.5l11 11", "M17.5 6.5l-11 11"],
  precedent: ["M14.5 6l-6 6 6 6"],
  suivant: ["M9.5 6l6 6-6 6"],
  modifier: ["M4.5 19.5h4l10-10-4-4-10 10z", "M13 7l4 4"],
  supprimer: ["M4.5 7h15", "M9.5 7V4.5h5V7", "M6.5 7l1 12.5h9l1-12.5", "M10.5 11v5", "M13.5 11v5"],
};
function picto(nom) {
  const s = svgEl("svg", { viewBox: "0 0 24 24", class: "picto", "aria-hidden": "true", focusable: "false" });
  for (const d of PICTOS[nom] || []) s.append(svgEl("path", { d }));
  return s;
}

/** Signe + mot : l'état se lit à la forme, jamais à la seule couleur. */
function pastille(mot, signe, ton) {
  const p = el("span", "pastille" + (ton ? " pastille--" + ton : "")), s = el("i", "signe signe--" + (signe || "rond"));
  s.setAttribute("aria-hidden", "true");
  p.append(s, document.createTextNode(mot));
  return p;
}

/** Étiquette d'instrument : mono, capitales espacées, courte. */
const etiquette = (texte, cls) => el("span", "etiquette" + (cls ? " " + cls : ""), texte);

/** Réglet : graduation, trajet parcouru au signal jusqu'à un curseur lumineux, lecture au bout. */
function reglet(part, lecture, id) {
  const r = el("div", "reglet");
  r.style.setProperty("--part", String(Math.max(0, Math.min(1, part))));
  const graduation = el("div", "reglet__graduation");
  graduation.append(el("span", "reglet__parcouru"), el("span", "reglet__curseur"));
  const l = el("span", "reglet__lecture chiffre", lecture);
  if (id) l.id = id;
  r.append(graduation, l);
  return r;
}
