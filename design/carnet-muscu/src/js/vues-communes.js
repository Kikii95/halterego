// Outils communs des vues Nutrition, Suivi et Réglages : champs à brouillon (une saisie survit à un snapshot),
// rendu différé pendant la frappe, sections repliées, calcul déplié, jauge graduée, trace, nombres saisis à la française.
const BROUILLONS = new Map();
const DIFFERES = new Set();
const OUVERTS = new Set();

/** Un champ à libellé toujours visible ; sa valeur vient du brouillon tant qu'il n'est pas enregistré. */
function champSaisie(o) {
  const label = el("label", "champ-libelle" + (o.large ? " champ-libelle--large" : ""));
  const c = el("input", "champ" + (o.cls ? " " + o.cls : ""));
  c.id = o.id;
  c.type = o.type || "text";
  if (o.mode) c.inputMode = o.mode;
  if (o.indice) c.placeholder = o.indice;
  c.autocomplete = "off";
  for (const [k, v] of Object.entries(o.attrs || {})) c.setAttribute(k, v);
  c.value = BROUILLONS.has(o.id) ? BROUILLONS.get(o.id) : o.valeur == null ? "" : String(o.valeur);
  c.dataset.brouillon = "";
  label.append(el("span", "", o.libelle), c);
  return label;
}
const valeurDe = id => ($(id) ? $(id).value : BROUILLONS.get(id) || "");
const oublier = (...ids) => ids.forEach(id => BROUILLONS.delete(id));
const nombreSaisi = v => nombreOuNull(v);
const enSaisie = n => (n == null ? "" : String(n).replace(".", ","));
const slug = t => sansAccents(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Choix exclusif à boutons pressés ; `surChoix(valeur)` reçoit la valeur touchée. */
function groupeChoix(id, legende, options, actuel, surChoix) {
  const boite = el("div", "groupe-choix");
  const titre = el("p", "panneau__legende", legende);
  titre.id = id + "-legende";
  const groupe = el("div", "choix");
  groupe.setAttribute("role", "group");
  groupe.setAttribute("aria-labelledby", titre.id);
  for (const [valeur, libelle] of options) {
    const b = bouton(`${id}-${slug(valeur) || "aucun"}`, "choix__bouton", libelle);
    b.setAttribute("aria-pressed", String(valeur === actuel));
    b.addEventListener("click", () => surChoix(valeur));
    groupe.append(b);
  }
  boite.append(titre, groupe);
  return boite;
}

/** Section repliée : un bouton d'en-tête (titre + résumé), le contenu n'est construit qu'ouvert. */
function replie(id, titre, resume, contenu, rendu) {
  const ouvert = OUVERTS.has(id), boite = el("section", "replie surface" + (ouvert ? " replie--ouvert" : ""));
  const tete = bouton(id + "-bascule", "replie__tete");
  tete.setAttribute("aria-expanded", String(ouvert));
  tete.setAttribute("aria-controls", id);
  const h = el("h2", "replie__titre", titre);
  const fleche = el("span", "replie__fleche");
  fleche.setAttribute("aria-hidden", "true");
  tete.append(h, el("span", "replie__resume chiffre", resume), fleche);
  tete.addEventListener("click", () => { if (ouvert) OUVERTS.delete(id); else OUVERTS.add(id); rendu(); $(id + "-bascule")?.focus({ preventScroll: true }); });
  const corps = el("div", "replie__corps");
  corps.id = id;
  corps.hidden = !ouvert;
  if (ouvert) corps.append(...[contenu()].flat().filter(Boolean));
  boite.append(tete, corps);
  return boite;
}

/** Calcul déplié (DA, principe 3) : le bouton sous le chiffre, puis les lignes gravées une à une et la source. */
function calculDeplie(id, lignes, source, rendu) {
  const ouvert = OUVERTS.has(id), boite = el("div", "calcul");
  const b = bouton(id + "-bascule", "lien-bouton calcul__bascule", ouvert ? "Masquer le calcul" : "Voir le calcul");
  b.setAttribute("aria-expanded", String(ouvert));
  b.setAttribute("aria-controls", id);
  b.addEventListener("click", () => { if (ouvert) OUVERTS.delete(id); else OUVERTS.add(id); rendu(); $(id + "-bascule")?.focus({ preventScroll: true }); });
  const corps = el("dl", "calcul__lignes");
  corps.id = id;
  corps.hidden = !ouvert;
  if (ouvert) {
    lignes.forEach(([terme, valeur, signe], i) => {
      const l = el("div", "calcul__ligne" + (signe === "=" ? " calcul__ligne--total" : ""));
      l.style.setProperty("--i", String(i));
      l.append(el("dt", "", terme), el("dd", "chiffre", (signe && signe !== "=" ? signe + " " : "") + valeur));
      corps.append(l);
    });
    if (source) corps.append(el("p", "calcul__source", source));
  }
  boite.append(b, corps);
  return boite;
}

/** Jauge graduée aux quarts : la part atteinte au signal quand la cible est atteinte, sinon en clair. */
function jauge(part, atteinte) {
  const j = el("span", "jauge" + (atteinte ? " jauge--atteinte" : ""));
  j.setAttribute("aria-hidden", "true");
  j.style.setProperty("--part", String(Math.max(0, Math.min(1, part))));
  j.append(el("span", "jauge__plein"));
  return j;
}
function trace(part, cls) {
  const t = el("span", "trace" + (cls ? " " + cls : ""));
  t.setAttribute("aria-hidden", "true");
  t.style.setProperty("--part", String(Math.max(0, Math.min(1, part))));
  return t;
}

function lecture(lignes) {
  const dl = el("dl", "lecture");
  for (const [terme, valeur] of lignes) { const l = el("div", "lecture__ligne"); l.append(el("dt", "", terme), el("dd", "chiffre", valeur)); dl.append(l); }
  return dl;
}
function enteteSection(titre, id, resume) {
  const tete = el("div", "section__tete");
  const h = el("h2", "section__titre", titre);
  if (id) h.id = id;
  tete.append(h);
  if (resume) tete.append(el("span", "section__resume chiffre", resume));
  return tete;
}
function cascade(noeuds) { noeuds.forEach((n, i) => n && n.style && n.style.setProperty("--i", String(i))); return noeuds; }
const moisLong = cle => majuscule(dateMidi(cle + "-15").toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }));

/** Rendu qui garde le focus et la sélection d'un champ (le nœud est recréé, son id ne change pas). */
function garderFocus(rendre) {
  const a = document.activeElement, id = a && a.id;
  const sel = a && typeof a.selectionStart === "number" ? [a.selectionStart, a.selectionEnd] : null;
  rendre();
  const cible = id && $(id);
  if (!cible || document.activeElement === cible) return;
  cible.focus({ preventScroll: true });
  if (sel && typeof cible.setSelectionRange === "function") { try { cible.setSelectionRange(...sel); } catch { /* type sans sélection */ } }
}

const saisieDans = vue => { const a = document.activeElement; return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $("vue-" + vue).contains(a); };
/** Le rendu venu d'un snapshot attend la fin de la frappe ; les brouillons gardent ce qui est tapé. */
function inscrireVueProtegee(vue, rendre) {
  inscrireVue(vue, () => { if (saisieDans(vue)) DIFFERES.add(vue); else rendre(); });
  const hote = $("vue-" + vue);
  hote.addEventListener("input", e => { if (e.target.id && "brouillon" in e.target.dataset) BROUILLONS.set(e.target.id, e.target.value); });
  hote.addEventListener("focusout", () => setTimeout(() => {
    if (DIFFERES.has(vue) && !saisieDans(vue) && ROUTE.vue === vue) { DIFFERES.delete(vue); rendre(); }
  }));
}

/** Attente de la base : squelette à la forme de la vue (un chiffre, puis des lignes), titre gardé pour l'ancre. */
function rendreSquelette(vue, titre) {
  const h1 = el("h1", "titre-ecran", titre);
  h1.id = vue + "-titre";
  const tete = el("header", "entete-ecran");
  tete.append(h1);
  const blocs = ["squelette--chiffre", "squelette--ligne", "squelette--ligne", "squelette--ligne"].map(c => { const b = el("div", "squelette " + c); b.setAttribute("aria-hidden", "true"); return b; });
  vider($("vue-" + vue), tete, ...blocs);
  $("vue-" + vue).setAttribute("aria-busy", "true");
}
