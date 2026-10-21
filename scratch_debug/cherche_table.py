"""Cherche dans une feuille de valeur_tables.xlsx les lignes dont une colonne contient un texte (T-0071)."""
import sys
from openpyxl import load_workbook
wb = load_workbook("refs/observatoire-dpe/modele_donnee/valeur_tables.xlsx", read_only=True, data_only=True)
ws = wb[sys.argv[1]]
lignes = list(ws.iter_rows(values_only=True))
print(lignes[0])
for l in lignes[1:]:
    if any(sys.argv[2] in str(c) for c in l):
        print(l)
