"""Dessins SVG du Design System, lus dans les sources du dépôt : pictogrammes, emblème, anneau, plan de charge.

Rien n'est redessiné ici : les tracés viennent de components/signature/*.tsx, de design/embleme/ et des constantes
de matériel (core/constants.ts), pour que les aperçus restent fidèles au code.
"""
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
CENTIEMES = 100
LOURD_KG = 15
RAYON_ANNEAU = 47
PRECOMPTE_S = 10
GRADUATIONS = 312


def lire(chemin: str) -> str:
    return (RACINE / chemin).read_text()


def kg(n: float) -> str:
    return f"{n:g}".replace(".", ",")


# ---------- Pictogrammes (components/signature/Picto.tsx) ----------
def pictos() -> dict[str, str]:
    corps = lire("components/signature/Picto.tsx").split("const TRACES = {", 1)[1].split("} as const;", 1)[0]
    morceaux = re.split(r"^  (\w+): ", corps, flags=re.M)[1:]
    traces = {}
    for nom, jsx in zip(morceaux[::2], morceaux[1::2]):
        jsx = jsx.strip().rstrip(",").strip()
        if jsx.startswith("("):
            jsx = jsx[1:-1].strip()
        traces[nom] = re.sub(r"\s+", " ", jsx.replace("<>", "").replace("</>", "")).strip()
    return traces


def picto(trace: str, classe: str = "picto size-6") -> str:
    return f'<svg viewBox="0 0 24 24" aria-hidden="true" class="{classe}">{trace}</svg>'


# ---------- Emblème (design/embleme/*.svg) ----------
def embleme(fichier: str = "instrument.svg", classe: str = "", lueur: bool = True) -> str:
    svg = lire(f"design/embleme/{fichier}").strip()
    svg = svg.replace("<svg ", f'<svg class="{classe}" role="img" aria-label="HaltèrEgo" ', 1)
    if lueur:
        svg = svg.replace('fill="#c6f24e"', 'fill="#c6f24e" style="filter:drop-shadow(0 0 0.5rem rgb(198 242 78 / 0.55))"')
    return svg


# ---------- Anneau de repos (AnneauRepos.tsx) ----------
def chrono(secondes: int) -> str:
    return f"{secondes // 60}:{secondes % 60:02d}"


def anneau(restant: int, total: int, legende: str, style: str = "") -> str:
    part = min(1, max(0, restant / total))
    classes = "anneau anneau--precompte" if restant <= PRECOMPTE_S else "anneau"
    r = RAYON_ANNEAU
    return (f'<div class="{classes}" role="timer" aria-label="Repos restant {chrono(restant)}" style="{style}">'
            '<svg viewBox="0 0 100 100" aria-hidden="true">'
            f'<circle class="anneau__piste" cx="50" cy="50" r="{r}"/>'
            f'<circle class="anneau__graduation" cx="50" cy="50" r="{r - 4}" pathLength="{GRADUATIONS}"/>'
            f'<circle class="anneau__arc" cx="50" cy="50" r="{r}" pathLength="1" style="stroke-dashoffset:{1 - part:.4f}"/>'
            f'</svg><div class="anneau__centre"><span class="anneau__temps">{chrono(restant)}</span>'
            f'<span class="libelle">{legende}</span></div></div>')


# ---------- Plan de charge (PlanDeCharge.tsx, geometrie.ts, lib/training/disques.ts) ----------
def _geometrie():
    g = lire("components/signature/geometrie.ts")
    profils = {float(k): (int(h), int(l)) for k, h, l in re.findall(r"^\s+([\d.]+): \{ h: (\d+), l: (\d+) \}", g, re.M)}
    barre = {k: int(v) for k, v in re.findall(r"^\s+([A-Z_]+): (\d+),", g, re.M)}
    c = lire("core/constants.ts")
    barre_kg = float(re.search(r"BARRE_KG: ([\d.]+)", c).group(1))
    disques = [float(x) for x in re.search(r"DISQUES_KG: \[([^\]]+)\]", c).group(1).split(",")]
    return profils, barre, barre_kg, disques


def disques_par_cote(charge: float) -> list[float]:
    _, _, barre_kg, disques = _geometrie()
    reste = max(0, round((charge - barre_kg) / 2 * CENTIEMES))
    par_cote = []
    for d in disques:
        pas = round(d * CENTIEMES)
        while reste >= pas:
            par_cote.append(d)
            reste -= pas
    return par_cote


def _disques(par_cote: list[float], cote: str) -> str:
    profils, b, _, _ = _geometrie()
    bord = b["BUTEE_GAUCHE"] if cote == "gauche" else b["BUTEE_DROITE"]
    rects = []
    for i, d in enumerate(par_cote):
        h, l = profils[d]
        x = bord - l if cote == "gauche" else bord
        classe = "plan__disque plan__disque--lourd" if d >= LOURD_KG else "plan__disque"
        rects.append(f'<rect class="{classe}" style="--i:{i}" x="{x}" y="{b["AXE"] - h / 2:g}" width="{l}" height="{h}" rx="4"/>')
        bord = x - b["JEU"] if cote == "gauche" else x + l + b["JEU"]
    return f'<g class="{cote}">{"".join(rects)}</g>'


def plan(charge: float) -> str:
    _, b, _, _ = _geometrie()
    par_cote = disques_par_cote(charge)
    return (f'<svg class="plan" viewBox="0 0 {b["LARGEUR"]} {b["HAUTEUR"]}" role="img" aria-label="Barre chargée à {kg(charge)} kg">'
            '<rect class="plan__axe" x="146" y="127" width="308" height="6" rx="3"/>'
            '<rect class="plan__manchon" x="4" y="120" width="142" height="20" rx="4"/>'
            '<rect class="plan__manchon" x="454" y="120" width="142" height="20" rx="4"/>'
            '<rect class="plan__butee" x="136" y="108" width="8" height="44" rx="2"/>'
            '<rect class="plan__butee" x="456" y="108" width="8" height="44" rx="2"/>'
            f'{_disques(par_cote, "gauche")}{_disques(par_cote, "droite")}</svg>')


def legende_plan(charge: float) -> str:
    par_cote = disques_par_cote(charge)
    if not par_cote:
        return '<p class="plan__legende"><span>Barre nue, aucun disque</span></p>'
    chiffres = "".join(f'<span class="chiffre">{kg(d)}</span>' for d in par_cote)
    return f'<p class="plan__legende"><span>Par côté</span>{chiffres}<span>kg</span></p>'
