"""Dessins SVG partagés par le Design System et le canevas : afficheur, barre chargée, courbe, pictogrammes."""

SEGMENTS = {
    "a": "M8,6 L14,0 L46,0 L52,6 L46,12 L14,12 Z",
    "b": "M54,8 L60,14 L60,44 L54,50 L48,44 L48,14 Z",
    "c": "M54,54 L60,60 L60,90 L54,96 L48,90 L48,60 Z",
    "d": "M8,98 L14,92 L46,92 L52,98 L46,104 L14,104 Z",
    "e": "M6,54 L12,60 L12,90 L6,96 L0,90 L0,60 Z",
    "f": "M6,8 L12,14 L12,44 L6,50 L0,44 L0,14 Z",
    "g": "M8,52 L14,46 L46,46 L52,52 L46,58 L14,58 Z",
}
CHIFFRES = {
    "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
    "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
}

DISQUES = [(25, 230, 27), (20, 230, 23), (15, 204, 21), (10, 166, 19), (5, 116, 16), (2.5, 96, 12), (1.25, 80, 9)]


def chiffre_svg(c: str) -> str:
    allumes = CHIFFRES[c]
    paths = "".join(f'<path class="seg{" on" if s in allumes else ""}" d="{d}"/>' for s, d in SEGMENTS.items())
    return f'<svg viewBox="-2 -2 64 108" aria-hidden="true"><g transform="skewX(-6) translate(6 0)">{paths}</g></svg>'


def afficheur(texte: str, ambre: bool = False) -> str:
    morceaux = []
    for c in texte:
        if c == ":":
            morceaux.append('<svg viewBox="0 0 16 108" aria-hidden="true"><rect class="seg on" x="4" y="30" width="9" height="9"/>'
                            '<rect class="seg on" x="2" y="68" width="9" height="9"/></svg>')
        else:
            morceaux.append(chiffre_svg(c))
    cls = "afficheur afficheur--ambre" if ambre else "afficheur"
    return f'<div class="{cls}" role="timer" aria-label="{texte}">{"".join(morceaux)}</div>'


def disques_par_cote(charge: float, barre_kg: float = 20) -> list[float]:
    reste, choisis = (charge - barre_kg) / 2, []
    for kg, _, _ in DISQUES:
        while reste >= kg - 1e-9:
            choisis.append(kg)
            reste -= kg
    return choisis


def _classe(kg: float) -> str:
    return "disque-" + f"{kg:g}".replace(".", "-")


def barre(charge: float) -> str:
    dims = {kg: (h, w) for kg, h, w in DISQUES}
    choisis = disques_par_cote(charge)
    g, d = [], []
    xg, xd = 136, 464
    for i, kg in enumerate(choisis):
        h, w = dims[kg]
        g.append(f'<rect class="disque {_classe(kg)}" style="--i:{i}" x="{xg - w}" y="{130 - h / 2}" width="{w}" height="{h}" rx="3"/>')
        d.append(f'<rect class="disque {_classe(kg)}" style="--i:{i}" x="{xd}" y="{130 - h / 2}" width="{w}" height="{h}" rx="3"/>')
        xg -= w + 2
        xd += w + 2
    return ('<svg class="barre" viewBox="0 0 600 260" role="img" aria-label="Barre chargée à '
            f'{charge:g} kg"><defs><pattern id="moletage-barre" width="6" height="6" patternUnits="userSpaceOnUse">'
            '<path d="M0 3L3 0L6 3L3 6Z" fill="none" stroke="#141312" stroke-width=".8"/></pattern></defs>'
            '<rect class="acier" x="0" y="124" width="600" height="12" rx="2"/>'
            '<rect class="acier-clair" x="0" y="117" width="146" height="26" rx="3"/><rect class="acier-clair" x="454" y="117" width="146" height="26" rx="3"/>'
            '<rect class="acier" x="136" y="104" width="10" height="52" rx="2"/><rect class="acier" x="454" y="104" width="10" height="52" rx="2"/>'
            '<rect class="mollete" x="176" y="124" width="100" height="12"/><rect class="mollete" x="324" y="124" width="100" height="12"/>'
            f'<g class="gauche">{"".join(g)}</g><g class="droite">{"".join(d)}</g></svg>')


PESEES = [78.6, 78.9, 78.2, 78.5, 79.0, 78.4, 78.1, 78.7, 78.3, 78.0, 78.6, 78.2, 77.9, 78.4, 78.1, 77.8, 78.3, 78.0, 77.7, 78.1, 77.9]


def tendance(pesees: list[float], alpha: float = 0.1) -> list[float]:
    e, out = pesees[0], []
    for p in pesees:
        e += alpha * (p - e)
        out.append(e)
    return out


def courbe(pesees: list[float] = PESEES) -> str:
    bas, haut, larg, haut_px, marge = 77.5, 79.2, 560, 220, 34
    x = lambda i: marge + i * (larg - marge - 8) / (len(pesees) - 1)
    y = lambda v: 10 + (haut - v) / (haut - bas) * (haut_px - 30)
    grille = "".join(f'<line class="grille" x1="{marge}" x2="{larg}" y1="{y(v):.1f}" y2="{y(v):.1f}"/>'
                     f'<text x="0" y="{y(v) + 4:.1f}">{str(v).replace(".", ",")}</text>' for v in (77.5, 78.0, 78.5, 79.0))
    points = "".join(f'<circle class="brute" cx="{x(i):.1f}" cy="{y(p):.1f}" r="2.6"/>' for i, p in enumerate(pesees))
    trait = " ".join(f"{'M' if i == 0 else 'L'}{x(i):.1f},{y(e):.1f}" for i, e in enumerate(tendance(pesees)))
    return (f'<svg class="courbe" viewBox="0 0 {larg} {haut_px}" role="img" aria-label="Pesées et tendance sur 21 jours">'
            f'{grille}{points}<path class="tendance" d="{trait}"/></svg>')


pictos = {
    "jour": '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12"/><path d="M7 9v6M10 9v6M14 9h3v6h-3"/></svg>',
    "seance": '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12h22"/><rect x="5" y="6" width="2.5" height="12"/><rect x="16.5" y="6" width="2.5" height="12"/><rect x="3" y="8.5" width="2" height="7"/><rect x="19" y="8.5" width="2" height="7"/></svg>',
    "repas": '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="12" r="7"/><circle cx="11" cy="12" r="3.5"/><path d="M21 4v16M21 4c-1.6 1-2 3-2 6h2"/></svg>',
    "bilan": '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M3 4v16"/><path d="M6 15l4-4 3 2 6-6"/></svg>',
    "reglages": '<svg class="picto" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4a4 4 0 0 0-4 5L4 15l3 3 6-6a4 4 0 0 0 5-4l-2.5 1-2-2Z"/></svg>',
}
