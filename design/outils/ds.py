"""Génère le Design System Claude Design de HaltèrEgo (DA « l'instrument », retouche 1) depuis les sources du dépôt.

Usage : python3 design/outils/ds.py <dossier-ds> [commit]   (écrit <dossier-ds>/project/…)

Sources : app/styles/{tokens,cadre,composants}.css, components/signature/*.tsx, design/embleme/, docs/direction-artistique.md.
Les identifiants des assets déjà téléversés (emblème) se lisent dans <dossier-ds>/assets.json s'il existe :
{"instrument.svg": {"blob": "<id>", "size": 123}, …}.
Ensuite : python3 ~/.claude/skills/da/scripts/tokens-css.py <dossier-ds>, puis publier (design/outils/README-ds.md).
"""
import json
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

from dessins import RACINE, lire
from ds_apercus import composants
from ds_tokens import bundle_racine, tokens

POLICES = ("@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500"
           "&family=Hanken+Grotesk:ital,wght@0,200..700;1,400&display=swap');")
GROUPE_MARQUE = "Marque"
EMBLEMES = ("instrument.svg", "instrument-mark.svg")
DS = Path(sys.argv[1]).resolve()
PROJET = DS / "project"
COMMIT = sys.argv[2] if len(sys.argv) > 2 else "design/da"


def bundle() -> str:
    globals_css = lire("app/globals.css")
    racine_html = re.search(r"^html \{.*?^\}", globals_css, re.S | re.M).group(0)
    focus = re.search(r"^  :focus-visible \{.*?^  \}", globals_css, re.S | re.M).group(0)
    morceaux = [
        POLICES,
        "/* HaltèrEgo : bundle du Design System, généré par design/outils/ds.py. Ne pas éditer à la main. */",
        bundle_racine(),
        f"/* app/globals.css */\n{racine_html}\n{focus.replace('  ', '', 1)}\n",
        f"/* app/styles/cadre.css */\n{lire('app/styles/cadre.css')}",
        f"/* app/styles/composants.css */\n{lire('app/styles/composants.css')}",
        lire("design/outils/traductions.css"),
    ]
    return "\n".join(morceaux)


def couverture() -> str:
    ticks = "".join(f'<line class="grad{" grad--on" if i == 12 else ""}" x1="{544 + 24 * i}" y1="258" x2="{544 + 24 * i}" '
                    f'y2="{270 if i % 4 else 276}"/>' for i in range(17))
    return (
        '<!-- @dsCard height=288 -->\n<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>'
        'html,body{margin:0}body{width:60rem;height:18rem;position:relative;overflow:hidden;background:var(--fond);font-family:var(--font-texte)}'
        'svg{position:absolute;inset:0;width:100%;height:100%}'
        '.nom{position:absolute;left:2.5rem;bottom:2.25rem;max-width:27.5rem}'
        '.nom h1{margin:0;font-family:var(--font-texte);font-size:5rem;line-height:.92;font-weight:600;'
        'letter-spacing:-0.04em;color:var(--texte)}'
        '.nom p{margin:.75rem 0 0;font-size:.875rem;color:var(--texte-2)}'
        '.creux{fill:var(--creux)}.surf{fill:var(--surface)}.haute{fill:var(--surface-haute)}.bloc{rx:var(--rayon-carte)}'
        '.bord{fill:none;stroke:var(--filet);stroke-width:1}.trait{fill:var(--texte)}'
        '.plaque-bord{fill:none;stroke:#2a2a2d;stroke-width:2}'
        '.point{fill:var(--signal);filter:var(--lueur-fine)}'
        '.grad{stroke:var(--contour);stroke-width:1.5}.grad--on{stroke:var(--signal);filter:var(--lueur-fine)}'
        '</style></head><body>'
        '<svg viewBox="0 0 960 288" aria-hidden="true">'
        '<!-- Blocs : creux 440×288 (dalle), surface et surface-haute 160×88 (marches), plaque surface de l\'emblème 192. -->'
        '<!-- Agencement : une dalle sombre qui déborde à droite, l\'emblème posé dessus, deux marches étagées par la luminosité. -->'
        '<!-- Motif : graduations de l\'anneau de repos (contour), une seule allumée au signal : « un instrument de précision ». -->'
        '<!-- Pas : 24 (ecart-blocs 1.5rem), rayons : rayon-carte 0.75rem ; signal jamais en aplat (DA § 3.1). -->'
        '<rect class="creux bloc" x="520" y="-16" width="460" height="320"/>'
        '<rect class="bord bloc" x="520.5" y="-16" width="460" height="320"/>'
        '<rect class="haute bloc" x="824" y="48" width="160" height="88"/>'
        '<rect class="surf bloc" x="824" y="152" width="160" height="88"/>'
        '<svg x="584" y="48" width="192" height="192" viewBox="0 0 512 512">'
        '<rect class="surf" width="512" height="512" rx="112"/>'
        '<rect class="plaque-bord" x="1" y="1" width="510" height="510" rx="111"/>'
        '<rect class="trait" x="128" y="132" width="56" height="248" rx="28"/>'
        '<rect class="trait" x="328" y="132" width="56" height="248" rx="28"/>'
        '<rect class="trait" x="184" y="240" width="144" height="32" rx="6" opacity=".55"/>'
        '<circle class="point" cx="256" cy="256" r="22"/></svg>'
        f'{ticks}</svg>'
        '<div class="nom"><h1>HaltèrEgo</h1><p>Un instrument de mesure personnel : il tient le carnet, fait les calculs '
        'et les montre.</p></div></body></html>\n')


def assets_marque() -> dict:
    fichier = DS / "assets.json"
    if not fichier.exists():
        return {}
    blobs = json.loads(fichier.read_text())
    files = {nom: {"name": nom, "blob": blobs[nom]["blob"], "size": blobs[nom]["size"], "type": "image/svg+xml"}
             for nom in EMBLEMES if nom in blobs}
    return {GROUPE_MARQUE: {"name": GROUPE_MARQUE, "tile": "l", "order": list(files), "files": files}}


def index(maintenant: str) -> dict:
    chemin = PROJET / "design-system.json"
    idx = json.loads(chemin.read_text()) if chemin.exists() else {
        "v": 3, "layout": "files", "createdOnFiles": {"v": 1, "at": maintenant}, "title": "HaltèrEgo — Design System",
        "namespace": "HalterEgo", "libraries": [], "sections": {}, "groups": [], "assetGroups": {}, "blobs": {},
        "docs": {"readme": "project/README.md", "sections": []},
    }
    marque = assets_marque()
    if marque:
        idx["assetGroups"] = {**idx.get("assetGroups", {}), **marque}
        idx["groups"] = [GROUPE_MARQUE] + [g for g in idx.get("groups", []) if g != GROUPE_MARQUE]
    idx["lastChange"] = {"by": "Killian", "at": maintenant, "via": f"Kikii95/halterego@{COMMIT}",
                         "note": "Retouche 1 « l'instrument » : tokens, 10 composants signature, emblème, couverture."}
    return idx


def ecrire_composants() -> None:
    dossier = PROJET / "components"
    dossier.mkdir(parents=True, exist_ok=True)
    nouveaux = composants()
    for ancien in dossier.iterdir():
        if ancien.is_dir() and ancien.name not in nouveaux and ancien.name != "Cover":
            shutil.rmtree(ancien)
    for nom, (apercu, guide) in nouveaux.items():
        (dossier / nom).mkdir(exist_ok=True)
        (dossier / nom / "preview.html").write_text(apercu)
        (dossier / nom / "README.md").write_text(f"# {nom}\n\n{guide}\n")
    (dossier / "Cover").mkdir(exist_ok=True)
    (dossier / "Cover/preview.html").write_text(couverture())


def main() -> None:
    maintenant = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    PROJET.mkdir(parents=True, exist_ok=True)
    (PROJET / "tokens.json").write_text(json.dumps(tokens(COMMIT), ensure_ascii=False, indent=1) + "\n")
    shutil.copy(Path(__file__).with_name("README-ds.md"), PROJET / "README.md")
    ecrire_composants()
    (PROJET / "components/bundle.css").write_text(bundle())
    marque = PROJET / "assets" / GROUPE_MARQUE
    marque.mkdir(parents=True, exist_ok=True)
    (marque / "README.md").write_text(
        "# Marque\n\nL'emblème de HaltèrEgo, copié de `design/embleme/`. `instrument.svg` : icône d'app sur plaque "
        "`surface` (#131314, filet #2a2a2d), traits #ededed, point `signal` #c6f24e. `instrument-mark.svg` : la marque "
        "nue (traits #ededed, barre #8a8a8f, point #c6f24e), à poser sur `fond` ou `surface` uniquement.\n")
    (PROJET / "design-system.json").write_text(json.dumps(index(maintenant), ensure_ascii=False, indent=1) + "\n")
    print(f"{PROJET} : tokens, {len(composants())} composants, couverture, index ({RACINE.name}@{COMMIT})")


if __name__ == "__main__":
    main()
