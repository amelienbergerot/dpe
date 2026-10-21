"""Exporte en JSON les feuilles de valeur_tables.xlsx (tables de valeurs officielles de la méthode 3CL, dépôt public observatoire-dpe) (T-0071).

    python tools/exporter_valeur_tables.py [valeur_tables.xlsx] [sortie.json]

Par défaut : refs/observatoire-dpe/modele_donnee/valeur_tables.xlsx -> refs/valeur_tables_officielles.json. Nécessite openpyxl (python -m pip install openpyxl).
"""
import json
import sys

from openpyxl import load_workbook

source = sys.argv[1] if len(sys.argv) > 1 else "refs/observatoire-dpe/modele_donnee/valeur_tables.xlsx"
sortie = sys.argv[2] if len(sys.argv) > 2 else "refs/valeur_tables_officielles.json"
wb = load_workbook(source, read_only=True, data_only=True)
tables = {}
for ws in wb.worksheets:
    lignes = list(ws.iter_rows(values_only=True))
    if not lignes:
        continue
    entete = [str(c) for c in lignes[0]]
    tables[ws.title] = [dict(zip(entete, l)) for l in lignes[1:] if any(c is not None for c in l)]
with open(sortie, "w", encoding="utf-8") as f:
    json.dump(tables, f, ensure_ascii=False)
print(f"{len(tables)} feuilles, {sum(len(v) for v in tables.values())} lignes -> {sortie}")
