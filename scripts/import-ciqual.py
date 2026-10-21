"""Génère lib/foods/donnees/ciqual-2025.json depuis la table Ciqual de l'Anses (format .xlsx).

Usage : python3 scripts/import-ciqual.py <Table Ciqual 2025_FR_2025_11_03.xlsx>
Source : Anses. 2025. Table de composition nutritionnelle des aliments Ciqual (Licence Ouverte).
Téléchargement : https://ciqual.anses.fr/cms/telechargement

Valeurs pour 100 g. « traces » et « < x » valent 0 (quantités négligeables pour un journal) ; « - » = inconnu.
Les aliments moyens (groupe 00) et ceux sans énergie ni macros connues sont écartés.
"""

import json
import sys
from pathlib import Path

import openpyxl

COL = {"grp_code": 0, "ssgrp": 4, "grp": 3, "code": 6, "nom": 7, "kcal": 10, "proteines": 14, "glucides": 16, "lipides": 17}
SORTIE = Path(__file__).resolve().parent.parent / "lib" / "foods" / "donnees" / "ciqual-2025.json"
DECIMALES = 1


def valeur(brut):
    texte = str(brut or "").strip()
    if texte in ("", "-"):
        return None
    if texte.lower() == "traces" or texte.startswith("<"):
        return 0.0
    return round(float(texte.replace(",", ".")), DECIMALES)


def main(chemin):
    feuille = openpyxl.load_workbook(chemin, read_only=True).worksheets[0]
    groupes, aliments, ecartes = [], [], 0
    for i, ligne in enumerate(feuille.iter_rows(values_only=True)):
        if i == 0 or ligne[COL["grp_code"]] == "00":
            continue
        nutriments = [valeur(ligne[COL[k]]) for k in ("kcal", "proteines", "glucides", "lipides")]
        if any(v is None for v in nutriments):
            ecartes += 1
            continue
        groupe = (ligne[COL["ssgrp"]] or ligne[COL["grp"]] or "").strip()
        if groupe in ("", "-"):
            groupe = (ligne[COL["grp"]] or "").strip()
        if groupe not in groupes:
            groupes.append(groupe)
        aliments.append([int(ligne[COL["code"]]), ligne[COL["nom"]].strip(), groupes.index(groupe), *nutriments])
    aliments.sort(key=lambda a: a[0])
    donnees = {"source": "Anses. 2025. Table de composition nutritionnelle des aliments Ciqual", "groupes": groupes, "aliments": aliments}
    SORTIE.write_text(json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(aliments)} aliments, {len(groupes)} groupes, {ecartes} écartés → {SORTIE}")


if __name__ == "__main__":
    main(sys.argv[1])
