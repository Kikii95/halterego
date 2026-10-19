"""Génère le Design System Claude Design de HaltèrEgo à partir de la DA et de app/styles/signature.css.

Usage : python3 design/outils/ds.py <dossier-ds>   (écrit <dossier-ds>/project/…)
"""
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

from dessins import afficheur, barre, courbe, pictos

RACINE = Path(__file__).resolve().parents[2]
POLICES = ("@import url('https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;1,400"
           "&family=Barlow+Semi+Condensed:wght@500;600;700&family=Big+Shoulders+Display:wght@700;800;900&display=swap');")
DS = Path(sys.argv[1]).resolve() / "project"
COMMIT = sys.argv[2] if len(sys.argv) > 2 else "design/da"


def t(name, value, usage):
    return {"name": name, "value": value, "usage": usage}


COULEURS = [
    t("sol", "#141312", "Fond de toute page : caoutchouc de sol, avec le motif de granulés (.sol). Porte craie à 15,3:1."),
    t("sol-granule", "#2b2926", "Granulés EPDM du motif de sol. Jamais du texte."),
    t("boitier", "#1d1c1a", "Panneau, carte, barre de navigation (.boitier), toujours avec arete-usinee. Porte craie à 14:1."),
    t("boitier-haut", "#2a2926", "Panneau actif : la série en cours, un panneau pressé."),
    t("vitre", "#0e0d0c", "Vitre de l'afficheur, rail du rack, lampe éteinte."),
    t("arete", "#3a3834", "Filet supérieur usiné, séparateurs de 1 px, bordure des repères. Jamais du texte."),
    t("acier", "#8d9096", "Barre, moletage, pictogrammes inactifs du rack de navigation (5,3:1 sur boitier)."),
    t("acier-clair", "#c4c7cc", "Reflet de l'acier : manchons, moletage sous le pouce."),
    t("craie", "#ece9e1", "Texte principal ; ce qui est fait et validé (lampe blanche) ; bouton Valider. 15,3:1 sur sol, 14:1 sur boitier."),
    t("craie-2", "#b4b0a7", "Texte secondaire, formules substituées, unités. 8,6:1 sur sol, 7,9:1 sur boitier."),
    t("craie-3", "#8f8b83", "Légendes, numéros de série, source d'une formule. 5,5:1 sur sol, 5:1 sur boitier."),
    t("craie-halo", "#ece9e140", "Halo d'une lampe blanche allumée. Plafond alpha 0,25."),
    t("led", "#ff4436", "LE TEMPS et rien d'autre : segment allumé de l'afficheur (repos, chrono, séance en cours). 5,4:1 sur sol. Jamais une erreur."),
    t("led-eteint", "#ff44360f", "Segment éteint, visible comme sur le boîtier (6 %)."),
    t("led-halo", "#ff443659", "Halo d'un segment allumé. Plafond alpha 0,35, jamais sur du texte courant."),
    t("ambre", "#ffb21f", "Attention, décision à prendre : 10 dernières secondes, plateau, deload proposé, cible dépassée, anneau de focus. 10,3:1 sur sol."),
    t("ambre-halo", "#ffb21f40", "Halo d'un voyant ambre."),
    t("disque-25", "#d42a2f", "Disque de 25 kg (code IPF). Uniquement sur un disque dessiné."),
    t("disque-20", "#1d5fc4", "Disque de 20 kg (code IPF). Uniquement sur un disque dessiné."),
    t("disque-15", "#f0c130", "Disque de 15 kg (code IPF). Uniquement sur un disque dessiné."),
    t("disque-10", "#2c9a4c", "Disque de 10 kg (code IPF). Uniquement sur un disque dessiné."),
    t("disque-5", "#e9e7e1", "Disque de 5 kg (code IPF, blanc). Uniquement sur un disque dessiné."),
    t("disque-2-5", "#26262a", "Disque de 2,5 kg (noir). Uniquement sur un disque dessiné, avec son contour."),
    t("disque-1-25", "#a8acb3", "Disque de 1,25 kg (chromé). Uniquement sur un disque dessiné."),
]

TOKENS = {
    "name": "HaltèrEgo",
    "version": 1,
    "meta": {
        "source": "github",
        "repo": "Kikii95/halterego",
        "ref": COMMIT,
        "paths": {"docs": ["docs/direction-artistique.md"], "tokens": ["app/styles/tokens.css", "app/styles/signature.css"]},
        "synced": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    },
    "color": {"themes": [{"id": "salle", "name": "La salle (unique)"}], "tokens": COULEURS},
    "type": {
        "fonts": [],
        "families": {
            "affichage": "\"Big Shoulders Display\", \"Barlow Semi Condensed\", sans-serif",
            "texte": "Barlow, sans-serif",
            "serre": "\"Barlow Semi Condensed\", Barlow, sans-serif",
        },
        "groups": [
            {"name": "Affichage", "family": "affichage", "styles": [
                {"name": "charge-geante", "fontSize": "6rem", "lineHeight": 0.85, "fontWeight": 900, "sample": "102,5 kg",
                 "usage": "Le chiffre lu à un mètre (charge en cours, kcal restantes). App : clamp(4.5rem, 18vw, 9rem)."},
                {"name": "titre-ecran", "fontSize": "2.25rem", "lineHeight": 0.95, "fontWeight": 800, "letterSpacing": "0.01em", "sample": "SÉANCE B · HAUT",
                 "usage": "Titre d'écran, en capitales, aligné à gauche."},
                {"name": "valeur", "fontSize": "1.375rem", "lineHeight": 1, "fontWeight": 800, "sample": "3 064 kcal",
                 "usage": "Résultat d'une ligne de calcul, valeur d'un rack."},
            ]},
            {"name": "Texte", "family": "texte", "styles": [
                {"name": "corps", "fontSize": "1rem", "lineHeight": 1.5, "fontWeight": 400, "sample": "Ta tendance baisse de 0,3 kg par semaine.",
                 "usage": "Texte courant, explications du bilan."},
                {"name": "formule", "fontSize": "0.9375rem", "lineHeight": 1.45, "fontWeight": 400, "sample": "10 × 78,4 + 6,25 × 181 − 5 × 21 + 5",
                 "usage": "Formule substituée, chiffres tabulaires (tnum)."},
                {"name": "source", "fontSize": "0.8125rem", "lineHeight": 1.4, "fontWeight": 400, "fontStyle": "italic", "sample": "Mifflin et al., 1990",
                 "usage": "Source d'une formule, en craie-3."},
            ]},
            {"name": "Serré", "family": "serre", "styles": [
                {"name": "libelle", "fontSize": "0.875rem", "lineHeight": 1.2, "fontWeight": 600, "sample": "Repos",
                 "usage": "Libellés, unités, légendes d'afficheur. Jamais en capitales par réflexe."},
                {"name": "nav", "fontSize": "0.75rem", "lineHeight": 1.2, "fontWeight": 600, "sample": "Séance",
                 "usage": "Libellés du rack de navigation."},
            ]},
        ],
    },
    "spacing": {"tokens": [
        t("espace-1", "0.25rem", "Écart minimal (lampes, unité collée au chiffre)."),
        t("espace-2", "0.5rem", "Entre les boutons de réglage."),
        t("espace-3", "0.75rem", "Rembourrage vertical d'une ligne de série."),
        t("espace-4", "1rem", "Rembourrage d'un boîtier, gouttière mobile."),
        t("espace-6", "1.5rem", "Entre deux blocs d'un écran."),
        t("espace-8", "2rem", "Entre deux sections du bilan."),
    ]},
    "radius": {"tokens": [
        t("rayon-boitier", "0.375rem", "Panneaux, afficheur : arêtes usinées, presque vives."),
        t("rayon-touche", "0.5rem", "Boutons de réglage, Valider, repère de calibrage."),
    ]},
    "shadow": {"tokens": [
        t("arete-usinee", "inset 0 1px 0 #3a3834", "Filet supérieur de tout boîtier. Aucune ombre floue ailleurs."),
        t("vitre-creux", "inset 0 2px 6px #00000080", "Creux de la vitre de l'afficheur."),
    ]},
}


def carte(group, height, subtitle, corps, largeur=None):
    w = f' width={largeur}' if largeur else ""
    return (f'<!-- @dsCard group="{group}" height={height}{w} subtitle="{subtitle}" -->\n'
            '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0}'
            'body{padding:20px;box-sizing:border-box;min-height:100vh}</style></head>'
            f'<body class="sol">{corps}</body></html>\n')


def composants():
    serie = lambda n, kg, reps, rpe, etat, lampes: (
        f'<li class="serie serie--{etat}"><span class="serie__num">{n}</span>'
        f'<span class="chiffre serie__valeurs">{kg}<span class="unite">kg</span><span class="serie__fois">×</span>{reps}'
        f'<span class="serie__rpe">@{rpe}</span></span>{lampes}</li>')
    l3 = lambda c: '<span class="lampes">' + "".join(f'<span class="lampe lampe--{x}"></span>' if x else '<span class="lampe"></span>' for x in c) + "</span>"
    en_cours = ('<li class="serie serie--en-cours"><span class="serie__num">3</span>'
                '<span class="chiffre serie__valeurs">82,5<span class="unite">kg</span><span class="serie__fois">×</span>8</span>'
                '<div class="reglage"><button class="pas">−2,5</button><button class="pas">+2,5</button>'
                '<button class="pas">−1</button><button class="pas">+1</button>'
                '<button class="valider">Valider la série</button></div></li>')
    calc = [
        ("Métabolisme de base", "10 × 78,4 + 6,25 × 181 − 5 × 21 + 5", "1 815 kcal"),
        ("Dépense du jour", "1 815 × 1,55 (4 séances par semaine)", "2 814 kcal"),
        ("Cible prise de masse sèche", "2 814 + 250", "3 064 kcal"),
    ]
    lignes = "".join(f'<li class="calibre__ligne" style="--i:{i}"><span class="calibre__nom">{a}</span>'
                     f'<span class="calibre__resultat">{c}</span><span class="calibre__formule">{b}</span></li>'
                     for i, (a, b, c) in enumerate(calc))
    rack = [("Protéines", 142, 170, "plein"), ("Glucides", 280, 390, "hachure"), ("Lipides", 61, 92, "points")]
    rack_html = "".join(
        f'<div class="rack__ligne"><span class="rack__nom">{n}</span><span class="rack__valeur">{v} <small>/ {c} g</small></span>'
        f'<div class="rack__rail"><div class="rack__charge rack__charge--{s}" style="--part:{round(v / c * 100)}%;--i:{i}"></div></div></div>'
        for i, (n, v, c, s) in enumerate(rack))
    nav = "".join(f'<a href="#"{" aria-current=page" if k == "seance" else ""}>{pictos[k]}<span>{lbl}</span></a>'
                  for k, lbl in [("jour", "Aujourd'hui"), ("seance", "Séance"), ("repas", "Repas"), ("bilan", "Bilan")])
    return {
        "Afficheur": (carte("Le temps", 300, "Le chrono mural à segments : repos qui court, puis pré-décompte ambre",
                            f'<div style="display:flex;gap:28px;flex-wrap:wrap;align-items:flex-start"><div>{afficheur("1:30")}'
                            '<span class="afficheur__legende">Repos, série 3 sur 4</span></div>'
                            f'<div>{afficheur("0:08", ambre=True)}<span class="afficheur__legende">10 dernières secondes</span></div></div>'),
                      "L'afficheur à segments du chrono mural : le temps, et seulement le temps. Le consommateur fournit la durée "
                      "restante en secondes ; le composant dessine les 7 segments de chaque chiffre, éteints compris.\n\n"
                      "- Rouge `led` pendant le repos ; bascule en `ambre` clignotant à 1 Hz sur les 10 dernières secondes, "
                      "`navigator.vibrate(30)` à zéro.\n- À l'ouverture d'une séance : auto-test `88:88` 320 ms puis extinction "
                      "(classe `afficheur--autotest`).\n- Jamais un afficheur pour autre chose qu'une durée (pas de kcal, pas de charge)."),
        "BarreChargee": (carte("La charge", 380, "La barre olympique vue de face : quoi enfiler de chaque côté",
                               '<div style="max-width:520px"><p class="chiffre barre__total" style="margin:0">102,5<span class="unite">kg</span></p>'
                               f'{barre(102.5)}<p class="barre__detail">Barre de 20 kg, par côté : 25 + 15 + 1,25</p></div>'),
                         "La barre olympique vue de face, chargée des disques à mettre de chaque côté. Le consommateur fournit la "
                         "charge totale ; le calcul est glouton sur une barre de 20 kg (25, 20, 15, 10, 5, 2,5, 1,25).\n\n"
                         "- Les couleurs `disque-*` ne vivent qu'ici.\n- À chaque changement de charge, les disques s'enfilent du "
                         "plus lourd au plus léger (240 ms, décalage 50 ms).\n- Charge impossible à composer : la barre montre le "
                         "plus proche en dessous et l'écrit en `ambre`."),
        "LampesArbitre": (carte("La validation", 200, "Les trois lampes du juge : à faire, validée, sous la cible",
                                '<div style="display:grid;gap:22px"><div class="lampes lampes--juge lampes--allume">'
                                '<span class="lampe lampe--blanche"></span><span class="lampe lampe--blanche"></span><span class="lampe lampe--blanche"></span></div>'
                                '<div class="lampes lampes--juge"><span class="lampe lampe--ambre"></span><span class="lampe lampe--ambre"></span><span class="lampe"></span></div></div>'),
                          "Les trois lampes du juge de force. Trois blanches (`craie`) : série validée à la cible. Ambre : reps sous la "
                          "cible, la double progression attendra. Éteintes (`vitre`) : à faire.\n\n- Format juge (3 rem) au moment de "
                          "valider, format ligne (0,875 rem) dans le carnet.\n- S'allument en 140 ms, décalées de 70 ms, avec `vibrate(15)`."),
        "LigneSerie": (carte("La séance", 470, "Le carnet de salle : séries faites, série en cours au pouce, séries à faire",
                             '<ol class="series" style="max-width:420px">'
                             + serie(1, "80", 10, 7, "faite", l3(["blanche"] * 3))
                             + serie(2, "82,5", 8, 8, "faite", l3(["blanche"] * 3))
                             + en_cours
                             + serie(4, "82,5", 8, 8, "a-faire", l3([None] * 3)) + "</ol>"),
                       "La ligne du carnet de salle : `charge kg × reps @RPE`. La série en cours grandit et porte ses réglages : "
                       "±2,5 kg, ±1 rep, Valider, tous ≥ 3 rem de haut pour un pouce moite.\n\n- Faite : `craie` avec ses lampes. "
                       "À faire : 60 % d'opacité. Jamais de liseré coloré à gauche.\n- Les boutons de réglage prennent le moletage "
                       "sous le pouce (`acier-clair`, 90 ms)."),
        "EtiquetteCalibrage": (carte("Le calcul", 420, "Chaque chiffre porte sa formule, dépliée ligne par ligne",
                                     '<div class="boitier calibre" style="max-width:440px"><div class="calibre__tete">'
                                     '<p class="chiffre calibre__valeur" style="margin:0">3 064<span class="unite">kcal</span></p>'
                                     '<button class="calibre__repere" aria-expanded="true">Calcul</button></div>'
                                     f'<ol class="calibre__lignes">{lignes}</ol>'
                                     '<p class="calibre__source">Mifflin MD et al., Am J Clin Nutr 1990;51:241-7.</p></div>'),
                               "La tolérance gravée d'un disque calibré, transposée : chaque chiffre clé porte un repère « Calcul » qui "
                               "déplie sa formule. Le consommateur fournit les lignes (intitulé, formule avec les valeurs de Killian, "
                               "résultat) et la source.\n\n- Les lignes se gravent l'une après l'autre (`clip-path`, 160 ms, décalage 60 ms).\n"
                               "- Résultat en `affichage`, formule en `formule` (tnum), source en `source`.\n- Jamais un chiffre de cible sans repère."),
        "RackDuJour": (carte("La nutrition", 260, "Les macros chargées comme un rack : plein, hachures, points",
                             f'<div class="rack" style="max-width:420px">{rack_html}</div>'),
                       "Trois rails de rack où l'on charge les macros du jour. Le codage est la matière de la craie, jamais une "
                       "couleur : protéines en plein, glucides en hachures, lipides en points, toujours nommés.\n\n- Remplissage "
                       "500 ms, décalé de 80 ms.\n- Au-delà de la cible, le rail passe en `ambre` et le texte le dit."),
        "CourbePesee": (carte("Le bilan", 330, "La balance ment, la tendance non : pesées en poussière, tendance en trait de craie",
                              f'<div style="max-width:560px">{courbe()}<p class="afficheur__legende">Tendance 78,2 kg, −0,3 kg par semaine</p></div>'),
                        "Les pesées brutes en points de poussière de craie (`craie-3`) et la tendance lissée (moyenne mobile "
                        "exponentielle, α 0,1) en trait de `craie` plein. Le consommateur fournit les pesées datées.\n\n- La "
                        "tendance se trace en 900 ms, puis les points apparaissent.\n- Pas de remplissage sous la courbe, pas de dégradé."),
        "Moletage": (carte("Matières", 120, "Le quadrillage en losanges de la barre : séparateur et poignée",
                           '<div style="display:grid;gap:18px;max-width:420px"><hr class="moletage">'
                           '<div class="boitier" style="padding:16px"><span class="libelle">Séparateur entre deux exercices</span></div><hr class="moletage"></div>'),
                     "Le moletage de la barre olympique : séparateur entre deux blocs, poignée des feuilles glissantes. "
                     "Jamais un trait gris uni à la place."),
        "RackNavigation": (carte("Navigation", 150, "La barre du bas : quatre emplacements, l'actif chargé d'un trait de craie",
                                 f'<nav class="rack-nav" style="max-width:420px">{nav}</nav>'),
                           "La barre du bas, au pouce : Aujourd'hui, Séance, Repas, Bilan. L'emplacement actif reçoit un trait de "
                           "`craie` en haut et son libellé passe en `craie` ; les autres restent en `acier`. Pictogrammes au trait "
                           "d'acier (1,75 px à 24 px, extrémités carrées). Dès 64 em, le rack passe à gauche en colonne."),
    }


def cover():
    # Blocs : les disques 25, 20, 15, 10 de profil (disque-* × hauteurs IPF) ; arrangement : enfilés sur un manchon
    # qui sort du bord droit ; motif : le moletage de la barre (acier) ; pas : espace-2, rayons : rayon-boitier.
    disques = [("disque-25", 230, 30), ("disque-20", 230, 26), ("disque-15", 204, 24), ("disque-10", 166, 22)]
    x, svg = 560, []
    for cls, h, w in disques:
        svg.append(f'<rect class="{cls} d" x="{x}" y="{150 - h / 2}" width="{w}" height="{h}"/>')
        x += w + 4
    return ('<!-- @dsCard height=300 -->\n<!doctype html><html><head><meta charset="utf-8"><style>'
            'html,body{margin:0}body{width:960px;height:300px;position:relative;overflow:hidden}'
            '.nom{position:absolute;left:40px;bottom:40px;max-width:440px}'
            '.nom h1{margin:0;font-family:var(--font-affichage);font-size:80px;line-height:.92;font-weight:900;color:var(--craie)}'
            '.nom p{margin:12px 0 0;font-size:14px;color:var(--craie-2)}'
            'svg{position:absolute;inset:0}.acier{fill:var(--acier)}.d{rx:var(--rayon-boitier);stroke:#0000004d}'
            '.mol{fill:url(#mol)}'
            '</style></head><body class="sol"><svg width="960" height="300" viewBox="0 0 960 300">'
            '<defs><pattern id="mol" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4L4 0L8 4L4 8Z" fill="none" stroke="#141312" stroke-width="1"/></pattern></defs>'
            '<rect class="acier" x="480" y="140" width="80" height="20"/><rect class="mol" x="480" y="140" width="80" height="20"/>'
            '<rect class="acier" x="548" y="118" width="12" height="64"/>'
            '<rect class="acier" x="560" y="132" width="420" height="36"/>'
            + "".join(svg) +
            '</svg><div class="nom"><h1>HaltèrEgo</h1><p>Ton coach muscu et calories, qui montre ses calculs.</p></div></body></html>\n')


def main():
    (DS / "components").mkdir(parents=True, exist_ok=True)
    (DS / "tokens.json").write_text(json.dumps(TOKENS, ensure_ascii=False, indent=1) + "\n")
    signature = (RACINE / "app/styles/signature.css").read_text()
    (DS / "components/bundle.css").write_text(POLICES + "\n" + signature)
    shutil.copy(Path(__file__).with_name("README-ds.md"), DS / "README.md")
    for nom, (preview, guide) in composants().items():
        d = DS / "components" / nom
        d.mkdir(exist_ok=True)
        (d / "preview.html").write_text(preview)
        (d / "README.md").write_text(f"# {nom}\n\n{guide}\n")
    (DS / "components/Cover").mkdir(exist_ok=True)
    (DS / "components/Cover/preview.html").write_text(cover())
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    index = DS / "design-system.json"
    if not index.exists():
        index.write_text(json.dumps({
            "v": 3, "layout": "files", "createdOnFiles": {"v": 1, "at": now}, "title": "HaltèrEgo — Design System",
            "namespace": "HalterEgo", "libraries": [], "sections": {}, "groups": [], "assetGroups": {}, "blobs": {},
            "docs": {"readme": "project/README.md", "sections": []},
            "lastChange": {"by": "Killian", "at": now, "via": f"Claude Code · Kikii95/halterego@{COMMIT}",
                           "note": "Créé depuis docs/direction-artistique.md : tokens, 9 composants signature, couverture."},
        }, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()
