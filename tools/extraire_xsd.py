"""Extrait d'un XSD de l'observatoire DPE la structure utile à l'export (T-0068) : éléments enfants, obligatoires ou non, nillables ou non.

    python tools/extraire_xsd.py refs/observatoire-dpe/modele_donnee/DPEv2.6.xsd src/schema_dpe_xsd.json

Sortie : { "version": ..., "racine": noeud } avec noeud = { "e": { nom: { "r": 1 si obligatoire, "n": 1 si nillable, "m": 1 si répétable, "c": noeud } }, "x": [[nom, ...], ...] }
où "t" donne le type XSD de base d'une feuille et "x" liste les groupes de choix (un seul élément de chaque groupe est attendu). Seules les informations de structure sont conservées (pas de documentation).
Source : https://gitlab.com/observatoire-dpe/observatoire-dpe (licence ouverte 2.0).
"""

import json
import sys

from lxml import etree

XS = "{http://www.w3.org/2001/XMLSchema}"
schema = etree.parse(sys.argv[1]).getroot()
types = {t.get("name"): t for t in schema.findall(XS + "complexType")}
racines = {e.get("name"): e for e in schema.findall(XS + "element")}
simples = {t.get("name"): t for t in schema.findall(XS + "simpleType")}


def type_de_base(decl):
    """Type XSD de base d'un élément feuille (string, int, decimal, date, boolean…), en suivant les restrictions."""
    st = decl.find(XS + "simpleType")
    nom = decl.get("type")
    for _ in range(10):
        if st is None and nom in simples:
            st = simples[nom]
        if st is None:
            return nom.split(":")[-1] if nom else None
        restriction = st.find(XS + "restriction")
        if restriction is None:
            return None
        nom = restriction.get("base")
        st = restriction.find(XS + "simpleType")
        if st is None and nom not in simples:
            return nom.split(":")[-1] if nom else None
    return None


def noeud_de_type(complexe, profondeur):
    """Structure d'un xs:complexType (all / sequence / choice, éventuellement imbriqués)."""
    res = {"e": {}}
    groupes = []

    def parcourir(conteneur, dans_choix):
        for enfant in conteneur:
            if enfant.tag == XS + "element":
                nom = enfant.get("name") or enfant.get("ref")
                decl = enfant if enfant.get("name") else racines[enfant.get("ref")]
                fiche = {}
                if dans_choix is None and enfant.get("minOccurs", "1") != "0":
                    fiche["r"] = 1
                if enfant.get("nillable") == "true" or decl.get("nillable") == "true":
                    fiche["n"] = 1
                if enfant.get("maxOccurs", "1") != "1":
                    fiche["m"] = 1
                sous = None
                ct = decl.find(XS + "complexType")
                if ct is not None:
                    sous = noeud_de_type(ct, profondeur + 1)
                elif decl.get("type") in types:
                    sous = noeud_de_type(types[decl.get("type")], profondeur + 1)
                if sous is not None and (sous["e"] or sous.get("x")):
                    fiche["c"] = sous
                elif sous is None:
                    base = type_de_base(decl)
                    if base:
                        fiche["t"] = base
                res["e"][nom] = fiche
                if dans_choix is not None:
                    dans_choix.append(nom)
            elif enfant.tag == XS + "choice":
                groupe = []
                parcourir(enfant, groupe)
                groupes.append(groupe)
            elif enfant.tag in (XS + "sequence", XS + "all"):
                parcourir(enfant, dans_choix)

    parcourir(complexe, None)
    if groupes:
        res["x"] = groupes
    return res


dpe = racines["dpe"]
doc = dpe.find(XS + "annotation/" + XS + "documentation")
sortie = {"version": (doc.text or "").strip()[:120] if doc is not None else "", "racine": noeud_de_type(dpe.find(XS + "complexType"), 0)}
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(sortie, f, ensure_ascii=False, separators=(",", ":"))
    f.write("\n")


def compter(n):
    t = len(n["e"])
    for v in n["e"].values():
        if "c" in v:
            t += compter(v["c"])
    return t


print(f"{sortie['version']} : {compter(sortie['racine'])} éléments -> {sys.argv[2]}")
