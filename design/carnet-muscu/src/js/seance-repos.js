// Anneau de repos (DA § 5) : l'arc du signal se consume, sa pointe brille, les 10 dernières secondes respirent.
const TIC_MS = 250;
const MS_SECONDE = 1000;
const SECONDES_MINUTE = 60;
const AJOUT_REPOS_S = 15;
const PRECOMPTE_S = 10;
const RAYON_ANNEAU = 47;
const RAYON_GRADUATION = 43;
const CENTRE_ANNEAU = 50;
const RAYON_POINTE = 1.9;
const VIBRATION_MS = [200, 100, 200];
const REPOS = { fin: 0, total: 0, libelle: "", tic: 0, actif: false };

function chrono(ms) {
  const s = Math.max(0, Math.ceil(ms / MS_SECONDE));
  return Math.floor(s / SECONDES_MINUTE) + ":" + String(s % SECONDES_MINUTE).padStart(2, "0");
}

function construireAnneau() {
  const hote = $("minuteur-anneau");
  const svg = svgEl("svg", { viewBox: "0 0 100 100", "aria-hidden": "true", focusable: "false" });
  const cercle = (cls, r, extra) => svgEl("circle", { class: cls, cx: CENTRE_ANNEAU, cy: CENTRE_ANNEAU, r, ...extra });
  svg.append(
    cercle("anneau__piste", RAYON_ANNEAU),
    cercle("anneau__graduation", RAYON_GRADUATION),
    cercle("anneau__arc", RAYON_ANNEAU, { pathLength: "1", id: "minuteur-arc" }),
    svgEl("circle", { class: "anneau__pointe", id: "minuteur-pointe", r: RAYON_POINTE, cx: CENTRE_ANNEAU + RAYON_ANNEAU, cy: CENTRE_ANNEAU }),
  );
  hote.prepend(svg);
  $("minuteur-plus").addEventListener("click", ajouterRepos);
  $("minuteur-passer").addEventListener("click", arreterRepos);
}

function majRepos() {
  const reste = REPOS.fin - Date.now();
  const part = REPOS.total > 0 ? Math.min(1, Math.max(0, reste / REPOS.total)) : 0;
  const angle = part * 2 * Math.PI;
  $("minuteur-arc").style.strokeDashoffset = String(1 - part);
  $("minuteur-pointe").setAttribute("cx", String(CENTRE_ANNEAU + RAYON_ANNEAU * Math.cos(angle)));
  $("minuteur-pointe").setAttribute("cy", String(CENTRE_ANNEAU + RAYON_ANNEAU * Math.sin(angle)));
  $("minuteur-temps").textContent = chrono(reste);
  $("minuteur-total").textContent = "sur " + chrono(REPOS.total);
  $("minuteur-anneau").classList.toggle("anneau--precompte", reste > 0 && reste <= PRECOMPTE_S * MS_SECONDE);
  $("minuteur").classList.toggle("minuteur--fini", reste <= 0);
  $("minuteur-libelle").textContent = (reste > 0 ? "Repos · " : "À toi · ") + REPOS.libelle;
  if (reste > 0) return;
  clearInterval(REPOS.tic);
  REPOS.tic = 0;
  try { if (navigator.vibrate) navigator.vibrate(VIBRATION_MS); } catch { /* vibration refusée : sans effet */ }
}

function lancerRepos(secondes, libelle) {
  REPOS.total = secondes * MS_SECONDE;
  REPOS.fin = Date.now() + REPOS.total;
  REPOS.libelle = libelle === "exo suivant" ? "exo suivant" : libelle;
  REPOS.actif = true;
  $("minuteur").hidden = false;
  document.body.classList.add("en-repos");
  clearInterval(REPOS.tic);
  REPOS.tic = setInterval(majRepos, TIC_MS);
  majRepos();
}

function ajouterRepos() {
  REPOS.fin = Math.max(REPOS.fin, Date.now()) + AJOUT_REPOS_S * MS_SECONDE;
  REPOS.total = Math.max(REPOS.total, REPOS.fin - Date.now());
  if (!REPOS.tic) REPOS.tic = setInterval(majRepos, TIC_MS);
  majRepos();
}

function arreterRepos() {
  clearInterval(REPOS.tic);
  REPOS.tic = 0;
  REPOS.actif = false;
  $("minuteur").hidden = true;
  document.body.classList.remove("en-repos");
}
