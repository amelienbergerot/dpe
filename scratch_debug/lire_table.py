"""Affiche des lignes d'une feuille de refs/observatoire-dpe/modele_donnee/valeur_tables.xlsx (T-0071).
   python scratch_debug/lire_table.py <feuille> [colonne=valeur ...]"""
import sys
from openpyxl import load_workbook

wb = load_workbook("refs/observatoire-dpe/modele_donnee/valeur_tables.xlsx", read_only=True, data_only=True)
if len(sys.argv) < 2:
    print(" | ".join(wb.sheetnames))
    sys.exit()
ws = wb[sys.argv[1]]
lignes = list(ws.iter_rows(values_only=True))
entete = [str(c) for c in lignes[0]]
filtres = dict(a.split("=", 1) for a in sys.argv[2:])
print(entete)
for l in lignes[1:]:
    d = dict(zip(entete, l))
    if all(str(d.get(k)) == v for k, v in filtres.items()):
        print(l)
