"""tokens.json du Design System : valeurs exactes lues dans app/styles/tokens.css, annotées pour l'usage.

Chaque variable de tokens.css doit être classée ici (couleur, ombre, rayon, police ou bundle) : une variable ajoutée
au code sans être classée arrête la génération plutôt que de disparaître en silence du Design System.
"""
import re
from datetime import datetime, timezone

from dessins import lire

SOURCE = "app/styles/tokens.css"
FOND, SURFACE, HAUTE = "fond", "surface", "surface-haute"

# (nom, usage, fonds sur lesquels le contraste est calculé)
COULEURS = [
    ("fond", "Fond de toute page (body.fond, grain 4 % et vignette). Noir neutre, aucune teinte.", ()),
    ("creux", "Le niveau le plus bas : un puits, un champ creusé sous le fond.", ()),
    ("surface", "Carte et panneau (.surface) avec filet, lustre et ombre-relief.", ()),
    ("surface-haute", "Surface relevée : la prochaine série, un menu, le survol de la navigation latérale.", ()),
    ("filet", "Filet de 1 px : bord des surfaces, séparateurs, piste de l'anneau, rail des jauges. Jamais du texte.", ()),
    ("contour", "Bordure d'un bouton à contour, graduations de l'anneau, bord d'une surface survolée.", ()),
    ("contour-champ", "Bord d'un champ de saisie, butées du plan de charge, point de série éteint. Sous 3:1 sur surface : valeur du code gardée telle quelle.", (FOND, SURFACE)),
    ("texte", "Texte principal et grands chiffres.", (FOND, SURFACE, HAUTE)),
    ("texte-2", "Texte secondaire : noms des lignes de calcul, légendes du plan de charge, jauge des glucides.", (FOND, SURFACE, HAUTE)),
    ("texte-3", "Étiquettes en capitales, unités, formules, sources, jauge des lipides.", (FOND, SURFACE, HAUTE)),
    ("signal", "LA seule couleur : ce qui avance maintenant (arc du repos, série validée, cible atteinte, actif, focus). "
               "En lumière ou en trait, jamais en aplat ni en grand fond.", (FOND, SURFACE)),
    ("signal-texte", "Le signal quand il porte du texte : temps du pré-décompte, bouton « Le calcul » ouvert.", (FOND, SURFACE)),
    ("signal-doux", "Lavis presque noir d'un état actif ; jamais une surface claire.", ()),
    ("signal-bord", "Bordure d'un contrôle actif (bouton du calcul déplié).", ()),
    ("alerte", "Une erreur, une suppression. En texte et en filet, jamais en fond ; jamais pour l'effort.", (FOND, SURFACE)),
    ("alerte-doux", "Lavis presque noir derrière un message d'erreur.", ()),
    ("inverse", "Fond du bouton principal (clair sur noir), jamais coloré.", ()),
    ("sur-inverse", "Texte posé sur inverse (le bouton principal).", ("inverse",)),
    ("fx-lueur-pointeur", "Lueur qui suit le pointeur sur les surfaces data-lueur. Plafond alpha 0,07.", ()),
]
OMBRES = {
    "lueur": "La lumière du signal : point validé, jauge atteinte, filet actif de la navigation. Plafond α 0,6 + 0,2.",
    "ombre-relief": "Ombre de toute surface au repos : un filet noir dessous, une ombre profonde et serrée.",
    "ombre-survol": "Surface survolée (data-lueur) : ombre plus profonde, filet qui s'éclaire.",
    "anneau": "Anneau de focus, avec outline 1,5 px signal décalé de 2 px (app/globals.css).",
}
RAYONS = {
    "rayon-carte": "Surfaces, cartes, panneaux.",
    "rayon-bouton": "Boutons, liens de la navigation latérale, champs.",
    "rayon-petit": "Petites pièces : pastilles, étiquettes.",
}
FAMILLES = {"font-texte": "texte", "font-chiffre": "chiffre"}
BUNDLE = {"lueur-fine", "lustre", "courbe-sortie", "courbe-douce", "fx-grain"}
ESPACES = [
    ("gouttiere", "3rem", "Gouttière latérale : clamp(1rem, 3vw, 3rem) (en-tête, contenu)."),
    ("contenu-max", "110rem", "Largeur max du contenu : min(100%, 110rem), centré (pas d'îlot en 4K)."),
    ("ecart-blocs", "1.5rem", "Entre deux blocs d'un écran (.seance gap, haut du contenu)."),
    ("rembourrage-surface", "1.25rem", "Rembourrage d'une surface de contenu (.seance__suite) ; 1rem 1,125rem pour le calcul."),
    ("ecart-ligne", "0.75rem", "Entre les colonnes d'une ligne de série, entre les lignes de calcul (0,625rem)."),
    ("trait-jauge", "0.25rem", "Épaisseur du rail d'une jauge de macro."),
    ("cible-tactile", "2.75rem", "Hauteur minimale d'un bouton (44 px)."),
    ("cible-seance", "3.5rem", "Hauteur des actions de séance (pouce moite, téléphone sur le banc)."),
]


def t(name, value, usage):
    return {"name": name, "value": value, "usage": usage}


def variables() -> dict[str, str]:
    return dict(re.findall(r"--([\w-]+):\s*([^;]+);", lire(SOURCE)))


def hexa(valeur: str) -> str:
    """rgb(198 242 78 / 0.6) → #c6f24e99 (le Design System ne lit pas toutes les syntaxes rgb)."""
    def conv(m):
        r, g, b, a = (float(x) for x in m.groups())
        return f"#{int(r):02x}{int(g):02x}{int(b):02x}{round(a * 255):02x}"
    return re.sub(r"rgb\((\d+) (\d+) (\d+) / ([\d.]+)\)", conv, valeur)


def _luminance(h: str) -> float:
    canaux = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in canaux]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contraste(a: str, b: str) -> str:
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return f"{(la + 0.05) / (lb + 0.05):.1f}".replace(".", ",") + ":1"


def couleurs(v: dict[str, str]) -> list[dict]:
    out = []
    for nom, usage, fonds in COULEURS:
        valeur = hexa(v[nom])
        if fonds:
            usage += " Contraste " + ", ".join(f"{contraste(valeur, v[f])} sur {f}" for f in fonds) + "."
        out.append(t(nom, valeur, usage))
    return out


def verifier(v: dict[str, str]) -> None:
    classees = {c[0] for c in COULEURS} | set(OMBRES) | set(RAYONS) | set(FAMILLES) | BUNDLE
    oubliees = set(v) - classees
    if oubliees:
        raise SystemExit(f"Variables de {SOURCE} non classées dans ds_tokens.py : {sorted(oubliees)}")


def style(name, size, weight, line, sample, usage, **extra):
    return {"name": name, "fontSize": size, "fontWeight": weight, "lineHeight": line, "sample": sample, "usage": usage, **extra}


TYPO = [
    {"name": "Grotesque", "family": "texte", "styles": [
        style("anneau-temps", "6.5rem", 200, 1, "1:30", "Le temps au centre de l'anneau. App : clamp(3.5rem, 17vw, 6.5rem).",
              letterSpacing="-0.06em"),
        style("charge-geante", "6.5rem", 250, 0.95, "82,5", "La prochaine charge, lue à un mètre. App : clamp(3.5rem, 14vw, 6.5rem).",
              letterSpacing="-0.05em"),
        style("nom-marque", "4.5rem", 600, 1, "HaltèrEgo", "Le nom sur la page d'entrée. App : clamp(2.5rem, 1.6rem + 4vw, 4.5rem).",
              letterSpacing="-0.04em"),
        style("valeur-calcul", "3.25rem", 250, 1, "3 064", "Le chiffre clé d'un calcul déplié. App : clamp(2.25rem, 1.6rem + 2.4vw, 3.25rem).",
              letterSpacing="-0.045em"),
        style("titre-ecran", "2.5rem", 600, 1.05, "Développé couché",
              "Titre d'écran, casse normale, aligné à gauche. App : clamp(1.75rem, 1.2rem + 1.6vw, 2.5rem).", letterSpacing="-0.025em"),
        style("corps", "1rem", 400, 1.5, "Ta tendance baisse de 0,3 kg par semaine.", "Texte courant, explications du bilan."),
        style("nom-ligne", "0.9375rem", 400, 1.4, "Métabolisme de base", "Nom d'une ligne de calcul ou d'une jauge, en texte-2."),
        style("source", "0.8125rem", 400, 1.4, "Mifflin MD et al., Am J Clin Nutr 1990;51:241-7.",
              "Source publiée d'une formule, en italique, texte-3.", fontStyle="italic"),
    ]},
    {"name": "Mono", "family": "chiffre", "styles": [
        style("valeur-serie", "1rem", 400, 1.4, "82,5 × 8", "Charge × reps d'une ligne de série, résultat d'une ligne de calcul."),
        style("formule", "0.8125rem", 400, 1.4, "10 × 78,4 + 6,25 × 181 − 5 × 21 + 5", "Formule aux valeurs substituées, en texte-3."),
        style("etiquette", "0.75rem", 500, 1.3, "PROCHAINE SÉRIE",
              "Étiquette (.libelle) : capitales, approche 0,08em, texte-3.", letterSpacing="0.08em"),
    ]},
]


def tokens(commit: str) -> dict:
    v = variables()
    verifier(v)
    return {
        "name": "HaltèrEgo",
        "version": 2,
        "meta": {
            "source": f"Kikii95/halterego@{commit}",
            "paths": {"docs": ["docs/direction-artistique.md"],
                      "tokens": [SOURCE, "app/styles/cadre.css", "app/styles/composants.css"]},
            "synced": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        },
        "color": {"themes": [{"id": "instrument", "name": "L'instrument (unique, sombre)"}], "tokens": couleurs(v)},
        "type": {"fonts": [], "families": {cle: v[nom] for nom, cle in FAMILLES.items()}, "groups": TYPO},
        "spacing": {"tokens": [t(*e) for e in ESPACES]},
        "radius": {"tokens": [t(nom, v[nom], usage) for nom, usage in RAYONS.items()]},
        "shadow": {"tokens": [t(nom, hexa(v[nom]), usage) for nom, usage in OMBRES.items()]},
    }


def bundle_racine() -> str:
    """Les valeurs que tokens.json ne sait pas porter (filtre, dégradé, courbes, opacité) : copiées telles quelles."""
    v = variables()
    lignes = "\n".join(f"  --{nom}: {v[nom]};" for nom in v if nom in BUNDLE)
    return f"/* Hors tokens.json : copiés de {SOURCE}. */\n:root {{\n{lignes}\n}}\n"
