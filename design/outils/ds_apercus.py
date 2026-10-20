"""Aperçus (preview.html) et consignes (README.md) des composants signature du Design System.

Markup statique fidèle aux composants React (components/signature/*.tsx, app/vitrine/SeanceRepos.tsx), stylé par
bundle.css (= cadre.css + composants.css du dépôt). Contenu réel : les données d'exemple de app/vitrine/donnees.ts.
"""
from dessins import anneau, chrono, embleme, kg, legende_plan, picto, pictos, plan

SERIES = [(1, 80, 10, "faite"), (2, 82.5, 8, "faite"), (3, 82.5, 8, "prochaine"), (4, 82.5, 8, "a-faire")]
POINT = {"faite": "point point--valide", "prochaine": "point", "a-faire": "point"}
CALCUL = [
    ("Métabolisme de base", "10 × 78,4 + 6,25 × 181 − 5 × 21 + 5", "1 815 kcal"),
    ("Dépense du jour", "1 815 × 1,55 (4 séances par semaine)", "2 814 kcal"),
    ("Cible prise de masse sèche", "2 814 + 250", "3 064 kcal"),
]
MACROS = [("proteines", "Protéines", 158, 158), ("glucides", "Glucides", 212, 380), ("lipides", "Lipides", 48, 85)]
NAV = [("jour", "Aujourd'hui"), ("seance", "Séance"), ("repas", "Repas"), ("bilan", "Bilan")]


def carte(group: str, height: int, subtitle: str, corps: str, style: str = "") -> str:
    return (f'<!-- @dsCard group="{group}" height={height} subtitle="{subtitle}" -->\n'
            '<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>'
            'html,body{margin:0}body{padding:1.25rem;box-sizing:border-box;min-height:100vh}'
            f'.rangee{{display:flex;flex-wrap:wrap;gap:1.5rem;align-items:flex-start}}{style}</style></head>'
            f'<body class="fond">{corps}</body></html>\n')


def ligne_serie(n: int, charge: float, reps: int, etat: str) -> str:
    return (f'<li class="series__ligne series__ligne--{etat}"><span class="libelle">Série {n}</span>'
            f'<span class="series__valeur">{kg(charge)} × {reps}</span>'
            f'<span class="{POINT[etat]}" role="img" aria-label="Série {n}"></span></li>')


def _anneau() -> tuple[str, str]:
    corps = ('<div class="rangee">'
             f'<div style="width:min(100%,15rem)">{anneau(90, 150, "Repos · série 3", "--taille-temps:3.75rem")}</div>'
             f'<div style="width:min(100%,15rem)">{anneau(8, 150, "Repos · série 3", "--taille-temps:3.75rem")}</div></div>')
    guide = ("L'anneau de repos : l'arc du signal se consume avec le temps restant, sa pointe brille, le temps s'écrit en grand "
             "au centre. Le consommateur fournit `restant` et `total` (secondes) et une `legende`.\n\n"
             "- Piste en `filet`, graduations en `contour`, arc en `signal` avec le filtre `--lueur-fine`.\n"
             "- Temps en `anneau-temps` (Hanken Grotesk 200, chiffres tabulaires) ; taille réglable par `--taille-temps`.\n"
             "- Sous 10 s, classe `anneau--precompte` : l'arc et le temps respirent (`steps(2)`, 1 s), le temps passe en `signal-texte`.\n"
             "- Un seul anneau par écran, le chiffre principal de l'écran de repos.")
    return carte("Séance", 320, f"Repos {chrono(90)} sur {chrono(150)}, puis le pré-décompte des 10 dernières secondes", corps), guide


def _plan() -> tuple[str, str]:
    corps = ('<div class="rangee"><div class="surface" style="padding:1.25rem;display:grid;gap:0.875rem;width:min(100%,26rem)">'
             '<span class="libelle">Prochaine série</span>'
             '<p class="charge-geante" style="margin:0;font-size:4rem">82,5<span class="unite">kg</span>'
             '<span class="charge-geante__fois">×</span>8</p>'
             f'{plan(82.5)}{legende_plan(82.5)}</div>'
             f'<div class="surface" style="padding:1.25rem;display:grid;gap:0.875rem;width:min(100%,18rem)">'
             f'<span class="libelle">État vide</span>{plan(20)}{legende_plan(20)}</div></div>')
    guide = ("Le plan de charge : la barre vue de face en schéma coté, monochrome, avec les disques à enfiler de chaque côté. "
             "Le consommateur fournit la `charge` totale ; le calcul est glouton sur une barre de 20 kg "
             "(25, 20, 15, 10, 5, 2,5, 1,25 ; `lib/training/disques.ts`).\n\n"
             "- Disques en `surface-haute` cerclés de `texte-3` ; 15 kg et plus : fond plus dense, cercle `texte-2`.\n"
             "- Jamais de couleur de disque (code IPF) : c'est un schéma, pas un objet de salle.\n"
             "- Les disques s'enfilent du plus lourd au plus léger (340 ms, décalage 50 ms).\n"
             "- Toujours suivi de sa légende « Par côté 25 · 5 · 1,25 kg ». La barre nue sert d'état vide.")
    return carte("Séance", 330, "82,5 kg : 25 + 5 + 1,25 par côté ; la barre nue en état vide", corps), guide


def _series() -> tuple[str, str]:
    lignes = "".join(ligne_serie(*s) for s in SERIES)
    corps = f'<ol class="surface series" style="width:min(100%,26rem);overflow:hidden">{lignes}</ol>'
    guide = ("La ligne de série : `Série n · charge × reps · point`. Le consommateur fournit le numéro, la charge, les reps "
             "et l'état (faite, prochaine, à faire).\n\n"
             "- Valeur en `valeur-serie` (Geist Mono), étiquette en `etiquette`.\n"
             "- La prochaine est relevée : fond `surface-haute` et un filet de `signal` de 2 px à gauche, rien d'autre.\n"
             "- À faire : valeur en `texte-3`. Lignes séparées par un `filet`, hauteur 3 rem.")
    return carte("Séance", 250, "Deux séries faites, la prochaine relevée d'un filet de signal, une à faire", corps), guide


def _point() -> tuple[str, str]:
    etats = [("point point--valide", "Validée à la cible"), ("point point--sous-cible", "Sous la cible"), ("point", "À faire")]
    corps = '<div class="rangee" style="gap:2.5rem">' + "".join(
        f'<div style="display:grid;gap:0.75rem;justify-items:start"><span class="{c}" role="img" aria-label="{t}" '
        f'style="transform:scale(2);transform-origin:left center"></span><span class="libelle">{t}</span></div>'
        for c, t in etats) + "</div>"
    guide = ("Le point de série : l'état d'une série en un point de 0,5 rem. Le consommateur fournit l'état "
             "(`valide`, `sous-cible`, `a-faire`).\n\n"
             "- Validée : plein de `signal` avec la `lueur`, s'allume en 600 ms (`scale .4 → 1.25 → 1`).\n"
             "- Sous la cible : cerclé de `signal`, vide : la double progression attendra.\n"
             "- À faire : cerclé de `contour-champ`. Jamais de rouge, jamais de coche verte.")
    return carte("Séance", 130, "Allumé, cerclé, éteint (agrandis ×2 pour la lecture)", corps), guide


def _calcul() -> tuple[str, str]:
    lignes = "".join(f'<li class="calcul__ligne" style="--i:{i}"><span class="calcul__nom">{n}</span>'
                     f'<span class="calcul__resultat">{r}</span><span class="calcul__formule">{f}</span></li>'
                     for i, (n, f, r) in enumerate(CALCUL))
    corps = ('<div class="surface calcul" data-lueur style="width:min(100%,28rem)"><div class="calcul__tete">'
             '<p class="calcul__valeur">3 064<span class="unite">kcal</span></p>'
             '<button type="button" class="calcul__bouton" aria-expanded="true">Masquer</button></div>'
             f'<div style="display:grid;gap:0.75rem"><hr class="filet"><ol class="calcul__lignes">{lignes}</ol>'
             '<p class="calcul__source">Mifflin MD et al., Am J Clin Nutr 1990;51:241-7.</p></div></div>')
    guide = ("Le calcul déplié : chaque chiffre clé montre sa formule, valeurs substituées, et sa source publiée. "
             "Le consommateur fournit la `valeur`, les `lignes` (nom, formule, résultat) et la `source`.\n\n"
             "- Valeur en `valeur-calcul` ; bouton « Le calcul » en pilule à contour, qui passe en `signal-texte` "
             "et `signal-bord` une fois ouvert.\n"
             "- Lignes : nom en `nom-ligne`, résultat en Geist Mono `texte`, formule en `formule`, gravées une à une "
             "(`clip-path`, 220 ms, décalage 60 ms).\n- Source en `source`. Jamais un chiffre de cible sans son calcul.")
    return carte("Calcul", 380, "La cible du jour dépliée : métabolisme, dépense, cible, source", corps), guide


def _jauges() -> tuple[str, str]:
    jauges = "".join(
        f'<div class="{"jauge jauge--atteinte" if g >= c else "jauge"}"><span class="jauge__nom">{nom}</span>'
        f'<span class="jauge__valeur">{g} <small>/ {c} g</small></span>'
        f'<div class="jauge__rail" role="img" aria-label="{nom} : {g} g sur {c} g">'
        f'<div class="jauge__charge jauge__charge--{m}" style="--part:{min(100, round(g / c * 100))}%;--i:{i}"></div></div></div>'
        for i, (m, nom, g, c) in enumerate(MACROS))
    corps = f'<div class="surface" style="padding:1.25rem;width:min(100%,26rem)"><div class="jauges">{jauges}</div></div>'
    guide = ("Les jauges des macros : un trait de 0,25 rem par macro, codé par la luminosité, jamais par la couleur. "
             "Le consommateur fournit, par macro, les grammes du jour et la cible.\n\n"
             "- Protéines en `texte`, glucides en `texte-2`, lipides en `texte-3`, toujours nommées.\n"
             "- Cible atteinte : le trait passe au `signal` avec la `lueur`. Pas de rouge au-delà.\n"
             "- Remplissage `scaleX(0 → 1)`, 500 ms, décalage 80 ms.")
    return carte("Nutrition", 230, "Protéines atteintes (signal), glucides et lipides en cours", corps), guide


def _boutons() -> tuple[str, str]:
    corps = ('<div class="rangee" style="gap:0.75rem;align-items:center">'
             '<button class="bouton bouton--grand">Passer le repos</button>'
             '<button class="bouton bouton--contour bouton--grand">+30 s</button>'
             '<button class="bouton bouton--discret">Annuler</button>'
             '<button class="bouton bouton--alerte">Supprimer la séance</button></div>')
    guide = ("Les boutons : le principal est l'`inverse` neutre (clair sur noir), les autres à contour. Le consommateur "
             "fournit le libellé, un verbe à l'infinitif ou une valeur (« +30 s »).\n\n"
             "- Principal : fond `inverse`, texte `sur-inverse` ; au survol, `texte` et un liseré de lumière du signal.\n"
             "- Contour : `surface` bordée de `contour` ; au survol, bord et halo du signal.\n"
             "- Alerte : texte et filet `alerte`, jamais un fond rouge. Hauteur `cible-tactile`, `cible-seance` en séance.\n"
             "- Classes `.bouton*` : traduction en CSS des variantes de `components/ui/button.tsx`.")
    return carte("Actions", 120, "Principal inverse, contour, discret, suppression", corps), guide


def _navigation() -> tuple[str, str]:
    p = pictos()
    liens = "".join(f'<a href="#"{" aria-current=page" if k == "seance" else ""}>{picto(p[k])}<span>{t}</span></a>'
                    for k, t in NAV)
    corps = f'<nav class="nav-app" style="width:min(100%,26rem);margin-top:1.5rem">{liens}</nav>'
    guide = ("La navigation : barre du bas au pouce (Aujourd'hui, Séance, Repas, Bilan), colonne à gauche dès 64 em. "
             "Le consommateur fournit les liens et la page courante (`aria-current`).\n\n"
             "- Inactif en `texte-3`, survol en `texte`.\n"
             "- Actif : libellé en `texte`, picto au `signal` avec `--lueur-fine`, et un filet lumineux de 1 px "
             "(en haut sur mobile, à gauche en colonne).\n- Fond `fond` à 86 % avec flou d'arrière-plan, filet en haut.")
    return carte("Navigation", 140, "La barre du bas, Séance active", corps), guide


def _pictos() -> tuple[str, str]:
    cases = "".join(f'<div style="display:grid;justify-items:center;gap:0.5rem;color:var(--texte-2)">{picto(tr)}'
                    f'<span class="libelle" style="font-size:0.625rem">{nom}</span></div>' for nom, tr in pictos().items())
    corps = ('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(5.5rem,1fr));gap:1.25rem 0.5rem">'
             f'{cases}</div>')
    guide = ("Les pictogrammes maison (`components/signature/Picto.tsx`) : trait de 1,6 à 24 unités, extrémités et angles "
             "arrondis, sans remplissage, couleur héritée (`currentColor`). Le consommateur fournit le `nom`.\n\n"
             "- `texte-3` au repos, `texte` au survol, `signal` seulement pour l'élément actif.\n"
             "- Pas de lucide, Feather ou Material ; pas d'emoji. État vide : la barre nue du plan de charge.")
    return carte("Iconographie", 300, "Le jeu complet, tel que le dessine Picto.tsx", corps), guide


def _embleme() -> tuple[str, str]:
    corps = ('<div class="rangee" style="align-items:center;gap:2rem">'
             f'{embleme(classe="e1")}{embleme(classe="e2")}'
             f'<div class="surface" style="padding:1rem">{embleme("instrument-mark.svg", "e2", lueur=False)}</div>'
             '<div style="display:grid;gap:0.25rem"><span class="titre-ecran">HaltèrEgo</span>'
             '<span class="libelle">Instrument de mesure personnel</span></div></div>')
    guide = ("L'emblème : un H tracé comme une barre vue de face (deux disques, une barre), un point de `signal` au centre. "
             "Fichiers : `design/embleme/instrument.svg` (sur plaque `surface`, icône d'app) et `instrument-mark.svg` "
             "(marque nue, sur fond sombre). Assets du groupe Marque.\n\n"
             "- Traits en `texte` (#ededed), barre centrale à 55 %, point en `signal` ; plaque `surface` et filet #2a2a2d.\n"
             "- Jamais recoloré, jamais sur fond clair, jamais de couleur ajoutée. Le point peut porter la lueur du signal.")
    return carte("Marque", 200, "Icône sur plaque, petite taille, marque nue, avec le nom",
                 corps, ".e1{width:7rem;height:7rem}.e2{width:3rem;height:3rem}"), guide


def composants() -> dict[str, tuple[str, str]]:
    return {
        "AnneauRepos": _anneau(), "PlanDeCharge": _plan(), "LigneSerie": _series(), "PointSerie": _point(),
        "CalculDeplie": _calcul(), "JaugesMacros": _jauges(), "Bouton": _boutons(), "Navigation": _navigation(),
        "Pictos": _pictos(), "Embleme": _embleme(),
    }
