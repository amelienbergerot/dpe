"""Valide des XML de DPE contre un XSD de l'observatoire DPE (T-0068).

    python tools/valider_xsd.py <schema.xsd> <fichier.xml> [fichier.xml ...] [--max=N] [--json]

Le schéma vient du dépôt public https://gitlab.com/observatoire-dpe/observatoire-dpe (modele_donnee/DPEv2.6.xsd, licence ouverte 2.0), cloné dans
refs/observatoire-dpe. Nécessite lxml (python -m venv refs/venv ; refs/venv/Scripts/python -m pip install lxml).
Sans --json : « OK » ou les premières erreurs (avec leur chemin XPath) par fichier, puis les messages les plus fréquents.
Avec --json : une liste [{ "fichier", "chemin", "ligne", "message" }] sur la sortie standard (pour les tests automatiques).
Les éléments `numero_dpe` et `statut` sont retirés avant validation : l'observatoire les ajoute au dépôt, ils ne font pas partie du XML déposé.
"""

import collections
import json
import re
import sys

from lxml import etree

args = [a for a in sys.argv[1:] if not a.startswith("--")]
maxi = next((int(a[6:]) for a in sys.argv[1:] if a.startswith("--max=")), 5)
en_json = "--json" in sys.argv[1:]
schema = etree.XMLSchema(etree.parse(args[0]))
frequences = collections.Counter()
rapport = []
ok = 0
for chemin in args[1:]:
    try:
        doc = etree.parse(chemin)
    except etree.XMLSyntaxError as e:
        rapport.append({"fichier": chemin, "chemin": "", "ligne": 0, "message": f"XML mal formé : {e}"})
        continue
    for nom in ("numero_dpe", "statut"):
        for e in doc.getroot().findall(nom):
            doc.getroot().remove(e)
    if schema.validate(doc):
        ok += 1
        if not en_json and len(args) <= 6:
            print(f"{chemin} : OK")
        continue
    erreurs = list(schema.error_log)
    for e in erreurs:
        rapport.append({"fichier": chemin, "chemin": e.path or "", "ligne": e.line, "message": e.message})
        frequences[re.sub(r"'[^']*'", "'…'", e.message)[:200]] += 1
    if not en_json and len(args) <= 6:
        print(f"{chemin} : {len(erreurs)} erreur(s)")
        for e in erreurs[:maxi]:
            print(f"   {e.path} (ligne {e.line}) : {e.message[:300]}")
if en_json:
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(rapport, ensure_ascii=False))
else:
    print(f"\n{ok} / {len(args) - 1} fichier(s) valide(s)")
    for message, n in frequences.most_common(12):
        print(f"  {n:5d} x {message}")
